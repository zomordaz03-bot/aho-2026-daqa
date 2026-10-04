import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Anonymous crash intake from customer devices. No user IDs, emails, phones or tokens stored.
const Body = z.object({
  platform: z.enum(["android", "ios", "web"]),
  appVersion: z.string().max(40).optional(),
  buildNumber: z.string().max(40).optional(),
  osVersion: z.string().max(60).optional(),
  deviceModel: z.string().max(80).optional(),
  message: z.string().min(1).max(1000),
  stack: z.string().max(8000).optional(),
  screen: z.string().max(200).optional(),
  isFatal: z.boolean().optional(),
});

function scrub(s?: string) {
  if (!s) return s;
  return s
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\+?\d[\d\s-]{8,}\d/g, "[phone]")
    .replace(/(eyJ[\w-]+\.[\w-]+\.[\w-]+)/g, "[token]")
    .replace(/(bearer|token|key|password|otp|code)=?[:\s"']*[\w.-]{6,}/gi, "$1=[redacted]")
    .replace(/[0-9a-f]{24}/gi, "[id]");
}

async function hash(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d)).slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function diagnose(r: { message: string; stack?: string; platform: string; appVersion?: string; screen?: string }) {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return null;
  const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      instructions:
        "You are a senior React Native/Expo and React engineer reviewing a crash from the AHO delivery app. Reply in Arabic, under 150 words: 1) likely root cause, 2) the exact code fix to apply, 3) severity (low/medium/high).",
      input: `Platform: ${r.platform} v${r.appVersion ?? "?"}\nScreen: ${r.screen ?? "?"}\nError: ${r.message}\nStack:\n${(r.stack ?? "").slice(0, 3000)}`,
    }),
  });
  if (!res.ok) return { status: `error_${res.status}`, text: null };
  const j: any = await res.json();
  const text =
    j.output_text ??
    j.output?.flatMap((o: any) => o.content ?? []).map((c: any) => c.text ?? "").join("").trim();
  return { status: text ? "done" : "empty", text: text || null };
}

export const Route = createFileRoute("/api/public/crash")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        if (raw.length > 12000) return new Response("Too large", { status: 413 });
        let parsed;
        try {
          parsed = Body.parse(JSON.parse(raw));
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        const message = scrub(parsed.message)!;
        const stack = scrub(parsed.stack);
        const firstFrame = (stack ?? "").split("\n").slice(0, 3).join("|");
        const fingerprint = await hash(`${parsed.platform}|${message.replace(/\d+/g, "#")}|${firstFrame}`);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const since = new Date(Date.now() - 3600_000).toISOString();
        const { count } = await supabaseAdmin
          .from("crash_reports")
          .select("id", { count: "exact", head: true })
          .eq("fingerprint", fingerprint)
          .gte("created_at", since);
        if ((count ?? 0) >= 50) return new Response(null, { status: 204 }); // flood guard

        const { data: prior } = await supabaseAdmin
          .from("crash_reports")
          .select("ai_diagnosis")
          .eq("fingerprint", fingerprint)
          .not("ai_diagnosis", "is", null)
          .limit(1);

        const { data: row } = await supabaseAdmin
          .from("crash_reports")
          .insert({
            fingerprint,
            platform: parsed.platform,
            app_version: parsed.appVersion,
            build_number: parsed.buildNumber,
            os_version: parsed.osVersion,
            device_model: parsed.deviceModel,
            message,
            stack,
            screen: scrub(parsed.screen),
            is_fatal: parsed.isFatal ?? false,
            ai_status: prior?.length ? "reused" : "pending",
            ai_diagnosis: prior?.[0]?.ai_diagnosis ?? null,
          })
          .select("id")
          .single();

        // AI reviewer: analyze each new crash type once.
        if (row && !prior?.length) {
          try {
            const d = await diagnose({ ...parsed, message, stack });
            if (d) await supabaseAdmin.from("crash_reports").update({ ai_status: d.status, ai_diagnosis: d.text }).eq("id", row.id);
          } catch {
            await supabaseAdmin.from("crash_reports").update({ ai_status: "error" }).eq("id", row.id);
          }
        }
        return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*" } });
      },
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type" },
        }),
    },
  },
});
