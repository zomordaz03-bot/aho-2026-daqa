// Email OTP: POST sends a code through Resend, PUT verifies it.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 45;

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

const sendSchema = z.object({
  email: z.string().trim().email().max(254),
  purpose: z.enum(["login", "register"]).default("login"),
});

const verifySchema = z.object({
  email: z.string().trim().email().max(254),
  purpose: z.enum(["login", "register"]).default("login"),
  code: z.string().trim().regex(/^\d{6}$/),
  // Unguessable id returned only to whoever requested this code; without it a
  // stranger cannot touch (or burn the attempts of) another person's code.
  requestId: z.string().uuid(),
});

async function hashCode(email: string, code: string) {
  const pepper = process.env["OTP_PEPPER"] ?? "";
  const bytes = new TextEncoder().encode(`${email.toLowerCase()}:${code}:${pepper}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateCode() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000;
  return n.toString().padStart(6, "0");
}

export const Route = createFileRoute("/api/auth/otp")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = sendSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "البريد الإلكتروني غير صحيح" }, 400);
        const email = parsed.data.email.toLowerCase();
        const purpose = parsed.data.purpose;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: last } = await supabaseAdmin
          .from("email_otps")
          .select("created_at")
          .eq("email", email)
          .eq("purpose", purpose)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (last?.created_at) {
          const elapsed = (Date.now() - new Date(last.created_at).getTime()) / 1000;
          if (elapsed < RESEND_COOLDOWN_SECONDS) {
            // Same response as a fresh send so callers can't learn recent activity.
            return json({
              ok: true,
              data: { expiresInMinutes: TTL_MINUTES, requestId: crypto.randomUUID() },
            });
          }
        }

        const code = generateCode();
        const codeHash = await hashCode(email, code);

        const { data: inserted, error: insertError } = await supabaseAdmin
          .from("email_otps")
          .insert({
            email,
            purpose,
            code_hash: codeHash,
            expires_at: new Date(Date.now() + TTL_MINUTES * 60_000).toISOString(),
          })
          .select("id")
          .single();
        if (insertError || !inserted) return json({ ok: false, error: "تعذر إنشاء كود التحقق" }, 500);

        try {
          const { sendEmail, otpEmailHtml } = await import("@/lib/resend.server");
          await sendEmail({
            to: email,
            subject: `كود التحقق: ${code}`,
            html: otpEmailHtml(code, TTL_MINUTES),
          });
        } catch (e) {
          console.error("OTP email failed", e);
          return json({ ok: false, error: "تعذر إرسال كود التحقق على البريد" }, 502);
        }

        return json({ ok: true, data: { expiresInMinutes: TTL_MINUTES, requestId: inserted.id } });
      },

      PUT: async ({ request }) => {
        const parsed = verifySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "الكود غير صحيح" }, 400);
        const email = parsed.data.email.toLowerCase();
        const { purpose, code, requestId } = parsed.data;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row } = await supabaseAdmin
          .from("email_otps")
          .select("id, code_hash, attempts, consumed_at, expires_at")
          .eq("id", requestId)
          .eq("email", email)
          .eq("purpose", purpose)
          .maybeSingle();

        if (!row) return json({ ok: false, error: "اطلب كود جديد الأول" }, 400);
        if (row.consumed_at) return json({ ok: false, error: "الكود ده اتستخدم قبل كده" }, 400);
        if (new Date(row.expires_at).getTime() < Date.now())
          return json({ ok: false, error: "الكود انتهت صلاحيته، اطلب كود جديد" }, 400);
        if (row.attempts >= MAX_ATTEMPTS)
          return json({ ok: false, error: "حاولت كتير، اطلب كود جديد" }, 429);

        const expected = await hashCode(email, code);
        if (expected !== row.code_hash) {
          await supabaseAdmin
            .from("email_otps")
            .update({ attempts: row.attempts + 1 })
            .eq("id", row.id);
          return json({ ok: false, error: "الكود غير صحيح" }, 400);
        }

        await supabaseAdmin
          .from("email_otps")
          .update({ consumed_at: new Date().toISOString() })
          .eq("id", row.id);

        return json({ ok: true, data: { verified: true } });
      },
    },
  },
});
