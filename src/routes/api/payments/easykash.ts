// Create and read EasyKash payment intents for the signed-in customer.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { customerSession, ownedOrder } from "@/lib/customer-session";
import { PAYMENT_RETURN_ORIGIN } from "@/lib/backend-config";
import { paymentSchema as createSchema, paymentTerms } from "@/lib/security-policy";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

type SessionUser = { id: string; name?: string | null; phone?: string | null; email?: string | null };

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
        const session = await customerSession(request);
        const user = session.user;
        if (!user) return json({ ok: false, error: session.status === 503 ? "الخدمة غير متاحة" : "غير مصرح" }, session.status);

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
        const session = await customerSession(request);
        const user = session.user;
        if (!user) return json({ ok: false, error: session.status === 503 ? "الخدمة غير متاحة" : "غير مصرح" }, session.status);

        const parsed = createSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "بيانات الدفع غير صالحة" }, 400);
        const p = parsed.data;
        let terms: ReturnType<typeof paymentTerms>;
        try {
          const order = p.purpose === "order" && p.metadata?.orderId
            ? await ownedOrder(request, user.id, p.metadata.orderId) : null;
          terms = paymentTerms(p, order ?? undefined);
        } catch { return json({ ok: false, error: "تعذر التحقق من قيمة الطلب أو الباقة" }, 409); }

        const reference =
          p.reference ?? `aho-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
        const redirectUrl = `${PAYMENT_RETURN_ORIGIN}/payment-result?ref=${encodeURIComponent(reference)}`;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error: insertError } = await supabaseAdmin.from("payment_intents").insert({
          reference,
          external_user_id: user.id,
          purpose: p.purpose,
          amount_piasters: terms.amount,
          payment_method: p.method,
          metadata: terms.metadata as never,
          redirect_url: redirectUrl,
        });
        if (insertError) return json({ ok: false, error: "تعذر بدء عملية الدفع" }, 500);

        try {
          const { createEasyKashPayment } = await import("@/lib/easykash.server");
          const result = await createEasyKashPayment({
            amountPiasters: terms.amount,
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
          const message = "تعذر فتح صفحة الدفع";
          return json({ ok: false, error: message }, 502);
        }
      },

      // Consume a paid intent exactly once.
      PUT: async ({ request }) => {
        const session = await customerSession(request);
        const user = session.user;
        if (!user) return json({ ok: false, error: session.status === 503 ? "الخدمة غير متاحة" : "غير مصرح" }, session.status);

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
