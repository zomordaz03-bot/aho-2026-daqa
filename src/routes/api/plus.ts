// AHO Plus subscription state (server-owned).
// Reads/writes go through the caller's AHO session; the row is keyed by the
// customer id resolved from the upstream backend.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { PRODUCTION_API_URL as UPSTREAM } from "@/lib/backend-config";

const subscribeSchema = z.object({
  plan: z.enum(["single", "family"]),
  cycle: z.enum(["monthly", "yearly"]),
  pricePiasters: z.number().int().min(0).max(100_000_000),
  renewalPricePiasters: z.number().int().min(0).max(100_000_000),
  trialDays: z.number().int().min(0).max(60).default(7),
  reference: z.string().max(64).optional(),
  method: z.string().max(32).optional(),
});

const patchSchema = z.object({ autoRenew: z.boolean() });

async function resolveUser(request: Request): Promise<string | null> {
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
    return id ? String(id) : null;
  } catch {
    return null;
  }
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

type Row = {
  plan: string;
  cycle: string;
  status: string;
  auto_renew: boolean;
  price_piasters: number;
  renewal_price_piasters: number;
  trial_ends_at: string | null;
  current_period_end: string | null;
  cancelled_at: string | null;
  last_event: string | null;
};

const SELECT =
  "plan, cycle, status, auto_renew, price_piasters, renewal_price_piasters, trial_ends_at, current_period_end, cancelled_at, last_event";

const shape = (r: Row | null) =>
  r
    ? {
        plan: r.plan,
        cycle: r.cycle,
        status: r.status,
        autoRenew: r.auto_renew,
        pricePiasters: r.price_piasters,
        renewalPricePiasters: r.renewal_price_piasters,
        trialEndsAt: r.trial_ends_at,
        currentPeriodEnd: r.current_period_end,
        cancelledAt: r.cancelled_at,
        lastEvent: r.last_event,
      }
    : null;

export const Route = createFileRoute("/api/plus")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const userId = await resolveUser(request);
        if (!userId) return json({ ok: false, error: "غير مصرح" }, 401);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("plus_subscriptions")
          .select(SELECT)
          .eq("external_user_id", userId)
          .maybeSingle();

        if (error) return json({ ok: false, error: "تعذر تحميل حالة الاشتراك" }, 500);
        return json({ ok: true, data: shape(data as Row | null) });
      },

      // Activate the 7-day trial after a successful payment authorization.
      POST: async ({ request }) => {
        const userId = await resolveUser(request);
        if (!userId) return json({ ok: false, error: "غير مصرح" }, 401);

        const parsed = subscribeSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "بيانات الاشتراك غير صالحة" }, 400);
        const p = parsed.data;

        const now = Date.now();
        const trialEnds = new Date(now + p.trialDays * 86400e3).toISOString();
        const periodEnd = new Date(
          now + (p.trialDays + (p.cycle === "yearly" ? 365 : 30)) * 86400e3,
        ).toISOString();

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("plus_subscriptions")
          .upsert(
            {
              external_user_id: userId,
              plan: p.plan,
              cycle: p.cycle,
              status: p.trialDays > 0 ? "trialing" : "active",
              auto_renew: true,
              price_piasters: p.pricePiasters,
              renewal_price_piasters: p.renewalPricePiasters,
              trial_ends_at: p.trialDays > 0 ? trialEnds : null,
              current_period_end: periodEnd,
              cancelled_at: null,
              provider_reference: p.reference ?? null,
              last_event: `payment.succeeded:${p.method ?? "card"}`,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "external_user_id" },
          )
          .select(SELECT)
          .maybeSingle();

        if (error) return json({ ok: false, error: "تعذر تفعيل الاشتراك" }, 500);
        return json({ ok: true, data: shape(data as Row | null) });
      },

      // Toggle auto-renew.
      PATCH: async ({ request }) => {
        const userId = await resolveUser(request);
        if (!userId) return json({ ok: false, error: "غير مصرح" }, 401);

        const parsed = patchSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "طلب غير صالح" }, 400);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("plus_subscriptions")
          .update({
            auto_renew: parsed.data.autoRenew,
            cancelled_at: parsed.data.autoRenew ? null : new Date().toISOString(),
            last_event: parsed.data.autoRenew ? "auto_renew.on" : "auto_renew.off",
            updated_at: new Date().toISOString(),
          })
          .eq("external_user_id", userId)
          .select(SELECT)
          .maybeSingle();

        if (error) return json({ ok: false, error: "تعذر تحديث التجديد التلقائي" }, 500);
        if (!data) return json({ ok: false, error: "لا يوجد اشتراك نشط" }, 404);
        return json({ ok: true, data: shape(data as Row | null) });
      },

      // Cancel immediately.
      DELETE: async ({ request }) => {
        const userId = await resolveUser(request);
        if (!userId) return json({ ok: false, error: "غير مصرح" }, 401);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("plus_subscriptions")
          .update({
            status: "cancelled",
            auto_renew: false,
            cancelled_at: new Date().toISOString(),
            last_event: "subscription.cancelled",
            updated_at: new Date().toISOString(),
          })
          .eq("external_user_id", userId)
          .select(SELECT)
          .maybeSingle();

        if (error) return json({ ok: false, error: "تعذر إلغاء الاشتراك" }, 500);
        return json({ ok: true, data: shape(data as Row | null) });
      },
    },
  },
});
