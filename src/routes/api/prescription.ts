// POST /api/prescription — reads a prescription photo for a pharmacy,
// matches medicines to its products, saves it and notifies the pharmacy team.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const UPSTREAM = "https://aho-psi.vercel.app/api";
const NOTIFY_TO = "support@aho-eg.com";

const bodySchema = z.object({
  storeId: z.string().min(1).max(64),
  image: z
    .string()
    .max(7_000_000)
    .regex(/^data:image\/(jpeg|jpg|png|webp|heic);base64,/),
});

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

function authHeaders(request: Request) {
  const h = new Headers({ accept: "application/json" });
  const a = request.headers.get("authorization");
  const c = request.headers.get("cookie");
  if (a) h.set("authorization", a);
  if (c) h.set("cookie", c);
  return h;
}

async function resolveUser(request: Request) {
  const h = authHeaders(request);
  if (!h.has("authorization") && !h.has("cookie")) return null;
  try {
    const res = await fetch(`${UPSTREAM}/auth/me`, { headers: h });
    if (!res.ok) return null;
    const body = (await res.json()) as Record<string, unknown>;
    const u = ((body?.data as Record<string, unknown>) ?? body) as Record<string, unknown>;
    const id = (u?._id ?? u?.id) as string | undefined;
    return id ? { id: String(id), name: (u?.name as string) || "", phone: (u?.phone as string) || "" } : null;
  } catch {
    return null;
  }
}

type P = { _id: string; name: string };
async function loadStore(request: Request, storeId: string) {
  const res = await fetch(`${UPSTREAM}/customer/stores/${encodeURIComponent(storeId)}`, {
    headers: authHeaders(request),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: { store?: { name?: string; type?: string }; menu?: Record<string, P[]>; products?: P[] } };
  const d = body.data;
  if (!d?.store) return null;
  const products = [...(d.products ?? []), ...Object.values(d.menu ?? {}).flat()];
  const seen = new Set<string>();
  const catalog = products
    .filter((p) => p?._id && p.name && !seen.has(p._id) && seen.add(p._id))
    .map((p) => ({ id: p._id, name: p.name }));
  return { name: d.store.name || "", type: d.store.type || "", catalog };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export const Route = createFileRoute("/api/prescription")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await resolveUser(request);
        if (!user) return json({ ok: false, error: "سجّل دخولك الأول عشان ترفع الروشتة" }, 401);

        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ ok: false, error: "صورة الروشتة غير صالحة أو حجمها كبير" }, 400);
        const { storeId, image } = parsed.data;

        const store = await loadStore(request, storeId);
        if (!store) return json({ ok: false, error: "الصيدلية مش موجودة" }, 404);
        if (store.type !== "pharmacy") return json({ ok: false, error: "الخدمة دي للصيدليات بس" }, 400);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
        const { count } = await supabaseAdmin
          .from("prescription_requests")
          .select("id", { count: "exact", head: true })
          .eq("external_user_id", user.id)
          .gte("created_at", since);
        if ((count ?? 0) >= 10) return json({ ok: false, error: "وصلت للحد الأقصى، جرّب بعد ساعة" }, 429);

        const { readPrescription, AiError } = await import("@/lib/prescription.server");
        let result;
        try {
          result = await readPrescription(image, store.catalog, request.signal);
        } catch (e) {
          const status = e instanceof AiError ? e.status : 502;
          return json({ ok: false, error: e instanceof Error ? e.message : "تعذر قراءة الروشتة" }, status);
        }
        if (!result.isPrescription)
          return json({ ok: false, error: "الصورة دي مش واضح إنها روشتة، صوّرها تاني بإضاءة كويسة" }, 422);

        // Save photo + result so the pharmacist can review it.
        const [, mime, b64] = image.match(/^data:(image\/[a-z]+);base64,(.*)$/) ?? [];
        const path = `${storeId}/${user.id}/${Date.now()}.${(mime || "image/jpeg").split("/")[1]}`;
        const bytes = Uint8Array.from(atob(b64 || ""), (c) => c.charCodeAt(0));
        const up = await supabaseAdmin.storage.from("prescriptions").upload(path, bytes, { contentType: mime });
        const { data: row } = await supabaseAdmin
          .from("prescription_requests")
          .insert({
            external_user_id: user.id,
            store_id: storeId,
            store_name: store.name,
            image_path: up.error ? null : path,
            items: result.items,
          })
          .select("id")
          .single();

        try {
          const signed = up.error
            ? null
            : (await supabaseAdmin.storage.from("prescriptions").createSignedUrl(path, 60 * 60 * 24 * 7)).data?.signedUrl;
          const rows = result.items
            .map((i) => `<tr><td>${esc(i.name)}</td><td>${esc(i.dose ?? "-")}</td><td>${i.quantity}</td><td>${i.productId ? "متوفر ✅" : "غير متوفر ❌"}</td></tr>`)
            .join("");
          const { sendEmail } = await import("@/lib/resend.server");
          await sendEmail({
            to: NOTIFY_TO,
            subject: `روشتة جديدة — ${store.name}`,
            html: `<div dir="rtl" style="font-family:Tahoma,Arial">
<h2 style="color:#1D4ED8">روشتة جديدة لصيدلية ${esc(store.name)}</h2>
<p>العميل: ${esc(user.name)} — ${esc(user.phone)}</p>
<table border="1" cellpadding="6" style="border-collapse:collapse"><tr><th>الدواء</th><th>التركيز</th><th>الكمية</th><th>الحالة</th></tr>${rows}</table>
${signed ? `<p><a href="${signed}">صورة الروشتة</a> (الرابط صالح 7 أيام)</p>` : ""}
</div>`,
          });
          if (row?.id) await supabaseAdmin.from("prescription_requests").update({ email_sent: true }).eq("id", row.id);
        } catch (e) {
          console.error("prescription email failed", e);
        }

        return json({ ok: true, data: { id: row?.id ?? null, items: result.items } });
      },
    },
  },
});
