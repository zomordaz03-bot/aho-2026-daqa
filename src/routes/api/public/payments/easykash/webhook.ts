// EasyKash payment callback.
// Configure this URL in the EasyKash dashboard, including the ?token= value:
//   https://<domain>/api/public/payments/easykash/webhook?token=<EASYKASH_WEBHOOK_TOKEN>
import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "crypto";
import { z } from "zod";
import { validPaidCallback } from "@/lib/security-policy";

const json = (data: unknown, status = 200) => Response.json(data, { status });

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function pick(payload: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === "string" && value) return value;
    if (typeof value === "number") return String(value);
  }
  return null;
}

export const Route = createFileRoute("/api/public/payments/easykash/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["EASYKASH_WEBHOOK_TOKEN"];
        if (!secret) return json({ ok: false }, 500);

        const token =
          new URL(request.url).searchParams.get("token") ??
          request.headers.get("x-easykash-token") ??
          "";
        if (!safeEqual(token, secret)) return json({ ok: false, error: "unauthorized" }, 401);

        let payload: Record<string, unknown>;
        try {
          payload = z.record(z.string().max(64), z.union([z.string().max(256), z.number().finite()])).parse(await request.json());
        } catch {
          return json({ ok: false, error: "invalid json" }, 400);
        }

        const reference = pick(payload, [
          "customerReference",
          "CustomerReference",
          "customer_reference",
          "merchantReference",
        ]);
        if (!reference) return json({ ok: false, error: "missing reference" }, 400);

        
        const rawStatus = (pick(payload, ["status", "Status", "paymentStatus"]) ?? "").toLowerCase();
        const paid = ["paid", "success", "successful", "completed", "captured"].includes(rawStatus);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: intent } = await supabaseAdmin
          .from("payment_intents")
          .select("reference,status,amount_piasters,currency,provider_reference")
          .eq("reference", reference)
          .maybeSingle();

        if (!intent) return json({ ok: false, error: "unknown reference" }, 404);
        // Already settled — acknowledge without changing anything.
        if (intent.status !== "pending") return json({ ok: true });
        if (paid && !validPaidCallback(payload, intent)) return json({ ok: false, error: "payment mismatch" }, 409);
        if (!paid && !["failed", "cancelled", "expired"].includes(rawStatus)) return json({ ok: true });

        const { error } = await supabaseAdmin
          .from("payment_intents")
          .update({
            status: paid ? "paid" : "failed",
            provider_reference: intent.provider_reference,
            paid_at: paid ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          })
          .eq("reference", reference)
          .eq("status", "pending");

        if (error) return json({ ok: false, error: "update failed" }, 500);
        return json({ ok: true });
      },
    },
  },
});
