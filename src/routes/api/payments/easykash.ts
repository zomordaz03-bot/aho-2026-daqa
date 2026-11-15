// Create and read EasyKash payment intents for the signed-in customer.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { PRODUCTION_API_URL as UPSTREAM } from "@/lib/backend-config";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

type SessionUser = { id: string; name?: string | null; phone?: string | null; email?: string | null };

async function resolveUser(request: Request): Promise<SessionUser | null> {
  const auth = request.headers.get("authorization");
  const cookie = request.headers.get("cookie");
  if (!auth && !cookie) return null;

  const headers = new Headers({ accept: "application/json" });
  if (auth) headers.set("authorization", auth);
  if (cookie) headers.set("cookie", cookie);

  try {
    const res = await fetch(`${UPSTREAM}/auth/me`, { headers });
    if (!res.ok) return null;
    const body = (await res.json()) as Record<string, unknown> | null;
    const u = ((body?.["data"] as Record<string, unknown>) ?? body) as Record<string, unknown>;
    const id = (u?.["_id"] ?? u?.["id"]) as string | undefined;
    if (!id) return null;
    return {
      id: String(id),
      name: (u?.["name"] as string) ?? null,
      phone: (u?.["phone"] as string) ?? null,
      email: (u?.["email"] as string) ?? null,
    };
  } catch {
    return null;
  }
}

const createSchema = z.object({
  purpose: z.enum(["wallet_topup", "order", "plus_subscription"]),
  amountPiasters: z.number().int().min(1000).max(100_000_000),
  method: z.enum(["card", "mobile_wallet", "kiosk"]),
  metadata: z.record(z.unknown()).optional(),
  // Optional client-generated reference (checkout needs it before the order is created).
  reference: z
    .string()
    .regex(/^aho-[a-z0-9-]{6,48}$/)
    .optional(),
});

const claimSchema = z.object({ reference: z.string().min(8).max(64) });

const SELECT =
  "reference, purpose, amount_piasters, status, payment_method, provider_reference, metadata";

type Row = {
  reference: string;
  purpose: string;
  amount_piasters: number;
  status: string;
  payment_method: string | null;
  provider_reference: string | null;
  metadata: Record<string, unknown> | null;
};

const shape = (r: Row) => ({
  reference: r.reference,
  purpose: r.purpose,
  amountPiasters: r.amount_piasters,
  status: r.status,
  paymentMethod: r.payment_method,
  providerReference: r.provider_reference,
  metadata: r.metadata ?? {},
});

export const Route = createFileRoute("/api/payments/easykash")({
  server: {
    handlers: {
      // Status of one intent (used by the return page while it waits for the gateway).
      GET: async ({ request }) => {
        const user = await resolveUser(request);
        if (!user) return json({ ok: false, error: "غير مصرح" }, 401);

        const params = new URL(request.url).searchParams;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Payments confirmed by the gateway that the app hasn't applied yet
        // (e.g. the customer paid inside their wallet app and never came back).
        if (params.get("pending") === "1") {
          const { data, error } = await supabaseAdmin
            .from("payment_intents")
            .select(SELECT)
            .eq("external_user_id", user.id)
            .eq("status", "paid")
            .order("created_at", { ascending: true })
            .limit(10);
          if (error) return json({ ok: false, error: "تعذر قراءة حالة الدفع" }, 500);
          return json({ ok: true, data: ((data ?? []) as Row[]).map(shape) });
        }

        const reference = params.get("reference");
        if (!reference) return json({ ok: false, error: "طلب غير صالح" }, 400);

        const { data, error } = await supabaseAdmin
          .from("payment_intents")
          .select(SELECT)
          .eq("reference", reference)
          .eq("external_user_id", user.id)
          .maybeSingle();

        if (error) return json({ ok: false, error: "تعذر قراءة حالة الدفع" }, 500);
        if (!data) return json({ ok: false, error: "عملية الدفع غير موجودة" }, 404);
        return json({ ok: true, data: shape(data as Row) });
      },

      POST: async ({ request }) => {
        const user = await resolveUser(request);
        if (!user) return json({ ok: false, error: "غير مصرح" }, 401);

        const parsed = createSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "بيانات الدفع غير صالحة" }, 400);
        const p = parsed.data;

        const reference =
          p.reference ?? `aho-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
        const origin = new URL(request.url).origin;
        const redirectUrl = `${origin}/payment-result?ref=${reference}`;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error: insertError } = await supabaseAdmin.from("payment_intents").insert({
          reference,
          external_user_id: user.id,
          purpose: p.purpose,
          amount_piasters: p.amountPiasters,
          payment_method: p.method,
          metadata: (p.metadata ?? {}) as never,
          redirect_url: redirectUrl,
        });
        if (insertError) return json({ ok: false, error: "تعذر بدء عملية الدفع" }, 500);

        try {
          const { createEasyKashPayment } = await import("@/lib/easykash.server");
          const result = await createEasyKashPayment({
            amountPiasters: p.amountPiasters,
            method: p.method,
            reference,
            redirectUrl,
            customer: { name: user.name, email: user.email, mobile: user.phone },
          });

          await supabaseAdmin
            .from("payment_intents")
            .update({
              provider_reference: result.providerReference,
              updated_at: new Date().toISOString(),
            })
            .eq("reference", reference);

          return json({ ok: true, data: { reference, redirectUrl: result.redirectUrl } });
        } catch (e) {
          await supabaseAdmin
            .from("payment_intents")
            .update({ status: "failed", updated_at: new Date().toISOString() })
            .eq("reference", reference);
          const message = e instanceof Error ? e.message : "تعذر فتح صفحة الدفع";
          return json({ ok: false, error: message }, 502);
        }
      },

      // Consume a paid intent exactly once.
      PUT: async ({ request }) => {
        const user = await resolveUser(request);
        if (!user) return json({ ok: false, error: "غير مصرح" }, 401);

        const parsed = claimSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "طلب غير صالح" }, 400);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("payment_intents")
          .update({ status: "claimed", updated_at: new Date().toISOString() })
          .eq("reference", parsed.data.reference)
          .eq("external_user_id", user.id)
          .eq("status", "paid")
          .select(SELECT)
          .maybeSingle();

        if (error) return json({ ok: false, error: "تعذر تأكيد الدفع" }, 500);
        if (!data) return json({ ok: false, error: "تم تنفيذ العملية بالفعل" }, 409);
        return json({ ok: true, data: shape(data as Row) });
      },
    },
  },
});
