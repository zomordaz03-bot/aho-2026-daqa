import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Partner sign-up from the mobile app. Stores the request and emails support.
const TYPES = ["market", "restaurant", "pharmacy", "cafe", "bakery", "other"] as const;
const TYPE_AR: Record<(typeof TYPES)[number], string> = {
  market: "سوبر ماركت / بقالة",
  restaurant: "مطعم",
  pharmacy: "صيدلية",
  cafe: "كافيه",
  bakery: "مخبز / حلويات",
  other: "نشاط آخر",
};
const PHONE = /^\+?\d{10,15}$/;
const Body = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(PHONE),
  whatsapp: z.string().trim().regex(PHONE),
  businessType: z.enum(TYPES),
  businessName: z.string().trim().max(100).optional(),
  city: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(500).optional(),
});

const esc = (s = "") => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const json = (status: number, message: string) => Response.json({ ok: status < 300, message }, { status });

export const Route = createFileRoute("/api/public/partner")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, "راجع البيانات: الاسم، ورقم موبايل وواتساب صحيحين، ونوع النشاط.");
        const d = parsed.data;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Abuse guard: max 3 requests per phone per day. Over-quota calls get the
        // same success reply, so the response never reveals stored requests.
        const since = new Date(Date.now() - 86400000).toISOString();
        const { count } = await supabaseAdmin.from("partner_requests").select("id", { count: "exact", head: true }).eq("phone", d.phone).gte("created_at", since);
        if ((count ?? 0) >= 3) return json(200, "تم استلام طلبك");

        const { data: row, error } = await supabaseAdmin
          .from("partner_requests")
          .insert({ name: d.name, phone: d.phone, whatsapp: d.whatsapp, business_type: d.businessType, business_name: d.businessName || null, city: d.city || null, notes: d.notes || null })
          .select("id")
          .single();
        if (error || !row) {
          console.error("partner insert failed", error?.message);
          return json(500, "حصلت مشكلة، حاول تاني بعد شوية.");
        }

        try {
          const { sendEmail } = await import("@/lib/resend.server");
          const r = (k: string, v?: string) => (v ? `<tr><td style="padding:8px;color:#64748b;white-space:nowrap">${k}</td><td style="padding:8px;font-weight:bold">${esc(v)}</td></tr>` : "");
          await sendEmail({
            to: "support@aho-eg.com",
            subject: `طلب انضمام شريك جديد — ${d.name} (${TYPE_AR[d.businessType]})`,
            html: `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#ffffff;font-family:Tahoma,Arial,sans-serif;color:#0f172a">
<div style="max-width:520px;margin:0 auto;padding:28px 22px">
<h1 style="margin:0;color:#1D4ED8;font-size:24px">AHO</h1>
<p style="margin:0 0 18px;font-size:11px;letter-spacing:3px;color:#F59E0B;font-weight:bold">ALL HOME ORDERS</p>
<h2 style="font-size:18px;margin:0 0 12px">طلب انضمام شريك جديد</h2>
<table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:12px">
${r("الاسم", d.name)}${r("الموبايل", d.phone)}${r("واتساب", d.whatsapp)}${r("نوع النشاط", TYPE_AR[d.businessType])}${r("اسم النشاط", d.businessName)}${r("المدينة / المنطقة", d.city)}${r("ملاحظات", d.notes)}
</table>
<p style="margin-top:16px"><a href="https://wa.me/${d.whatsapp.replace(/\D/g, "")}" style="background:#25D366;color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:bold">كلّمه على واتساب</a></p>
</div></body></html>`,
          });
          await supabaseAdmin.from("partner_requests").update({ email_sent: true }).eq("id", row.id);
        } catch (e) {
          console.error("partner email failed", (e as Error).message);
        }
        return json(200, "تم استلام طلبك");
      },
    },
  },
});
