// Payment provider webhook for AHO Plus subscriptions.
// Signature: HMAC-SHA256 over the raw body, hex, header `x-aho-signature`.
import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";
import { z } from "zod";

const eventSchema = z.object({
  event: z.enum([
    "payment.succeeded",
    "payment.failed",
    "trial.ended",
    "subscription.renewed",
    "subscription.cancelled",
  ]),
  customerId: z.string().min(1).max(64),
  reference: z.string().max(64).optional(),
  periodEnd: z.string().datetime().optional(),
});

const json = (data: unknown, status = 200) => Response.json(data, { status });

export const Route = createFileRoute("/api/public/plus/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["PLUS_WEBHOOK_SECRET"];
        if (!secret) return json({ ok: false }, 500);

        const raw = await request.text();
        const signature = request.headers.get("x-aho-signature") ?? "";
        const expected = createHmac("sha256", secret).update(raw).digest("hex");
        const a = Buffer.from(signature);
        const b = Buffer.from(expected);
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return json({ ok: false, error: "invalid signature" }, 401);
        }

        let payload: unknown = null;
        try {
          payload = JSON.parse(raw);
        } catch {
          return json({ ok: false, error: "invalid json" }, 400);
        }

        const parsed = eventSchema.safeParse(payload);
        if (!parsed.success) return json({ ok: false, error: "invalid payload" }, 400);
        const { event, customerId, periodEnd } = parsed.data;

        const patch: {
          last_event: string;
          updated_at: string;
          status?: string;
          auto_renew?: boolean;
          trial_ends_at?: string | null;
          current_period_end?: string | null;
          cancelled_at?: string | null;
        } = {
          last_event: event,
          updated_at: new Date().toISOString(),
        };

        if (event === "payment.succeeded" || event === "subscription.renewed") {
          patch["status"] = "active";
          patch["trial_ends_at"] = null;
          if (periodEnd) patch["current_period_end"] = periodEnd;
        } else if (event === "payment.failed") {
          patch["status"] = "past_due";
        } else if (event === "trial.ended") {
          patch["status"] = "active";
          patch["trial_ends_at"] = null;
        } else if (event === "subscription.cancelled") {
          patch["status"] = "cancelled";
          patch["auto_renew"] = false;
          patch["cancelled_at"] = new Date().toISOString();
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin
          .from("plus_subscriptions")
          .update(patch)
          .eq("external_user_id", customerId);

        if (error) return json({ ok: false, error: "update failed" }, 500);
        return json({ ok: true });
      },
    },
  },
});
