// AHO Plus subscription state (server-owned).
// Reads/writes go through the caller's AHO session; the row is keyed by the
// customer id resolved from the upstream backend.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { customerSession } from "@/lib/customer-session";

const subscribeSchema = z.object({ reference: z.string().regex(/^aho-[a-z0-9-]{6,48}$/) }).passthrough();
const patchSchema = z.object({ autoRenew: z.boolean() }).strict();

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
  "plan, cycle, status, auto_renew, price_piasters, renewal_price_piasters, trial_ends_at, current_period_end, cancelled_at, last_event, provider_reference";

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
        const session = await customerSession(request);
        const userId = session.user?.id;
        if (!userId) return json({ ok: false, error: session.status === 503 ? "الخدمة غير متاحة" : "غير مصرح" }, session.status);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("plus_subscriptions")
          .select(SELECT)
          .eq("external_user_id", userId)
          .maybeSingle();

        if (error) return json({ ok: false, error: "تعذر تحميل حالة الاشتراك" }, 500);
        if (data && ["active", "trialing"].includes(data.status)) {
          const { data: paid, error: paymentError } = await supabaseAdmin.from("payment_intents")
            .select("reference").eq("reference", data.provider_reference ?? "")
            .eq("external_user_id", userId).eq("purpose", "plus_subscription")
            .in("status", ["paid", "claimed"]).maybeSingle();
          if (paymentError) return json({ ok: false, error: "تعذر التحقق من الاشتراك" }, 503);
          if (!paid) return json({ ok: true, data: null });
        }
        return json({ ok: true, data: shape(data as Row | null) });
      },

      // Read the result of a verified payment; this endpoint never activates.
      POST: async ({ request }) => {
        const session = await customerSession(request);
        const userId = session.user?.id;
        if (!userId) return json({ ok: false, error: session.status === 503 ? "الخدمة غير متاحة" : "غير مصرح" }, session.status);

        const parsed = subscribeSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "بيانات الاشتراك غير صالحة" }, 400);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: intent } = await supabaseAdmin.from("payment_intents")
          .select("reference,status,purpose").eq("reference", parsed.data.reference)
          .eq("external_user_id", userId).maybeSingle();
        if (!intent || intent.purpose !== "plus_subscription" || !["paid", "claimed"].includes(intent.status)) {
          return json({ ok: false, error: "الاشتراك بيتفعل بعد تأكيد الدفع فقط" }, 409);
        }
        // Activation is atomic in the verified-payment trigger, never here.
        const { data, error } = await supabaseAdmin.from("plus_subscriptions")
          .select(SELECT).eq("external_user_id", userId)
          .eq("provider_reference", intent.reference).maybeSingle();
        if (error || !data) return json({ ok: false, error: "تأكيد الاشتراك قيد المعالجة" }, 409);
        return json({ ok: true, data: shape(data as Row | null) });
      },

      // Toggle auto-renew.
      PATCH: async ({ request }) => {
        const session = await customerSession(request);
        const userId = session.user?.id;
        if (!userId) return json({ ok: false, error: session.status === 503 ? "الخدمة غير متاحة" : "غير مصرح" }, session.status);

        const parsed = patchSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "طلب غير صالح" }, 400);

        if (parsed.data.autoRenew) return json({ ok: false, error: "التجديد يحتاج تأكيد دفع جديد" }, 409);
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
        const session = await customerSession(request);
        const userId = session.user?.id;
        if (!userId) return json({ ok: false, error: session.status === 503 ? "الخدمة غير متاحة" : "غير مصرح" }, session.status);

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
