// Manual photo upload: the main backend owns the attachment and pharmacy access.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { validatePrescriptionImage } from "@/lib/prescription-attachment";

import { PRODUCTION_API_URL as UPSTREAM } from "@/lib/backend-config";
const schema = z.object({ storeId: z.string().min(1).max(64), image: z.string().max(7_000_000) });
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });

export const Route = createFileRoute("/api/prescription")({
  server: { handlers: { POST: async ({ request }) => {
    const headers = new Headers({ accept: "application/json", "content-type": "application/json" });
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ ok: false, error: "سجّل دخولك الأول عشان تبعت الروشتة" }, 401);
    headers.set("authorization", authorization);
    try {
      const userResponse = await fetch(`${UPSTREAM}/auth/me`, { headers, signal: request.signal });
      if (!userResponse.ok) return json({ ok: false, error: userResponse.status === 401 ? "سجّل دخولك تاني عشان تكمل" : "تعذر التأكد من الحساب، حاول تاني" }, userResponse.status === 401 ? 401 : 503);
      const parsed = schema.safeParse(await request.json().catch(() => null));
      if (!parsed.success || !validatePrescriptionImage(parsed.data.image)) return json({ ok: false, error: "صورة الروشتة غير صالحة أو حجمها كبير" }, 400);
      const { storeId, image } = parsed.data;
      const storeResponse = await fetch(`${UPSTREAM}/customer/stores/${encodeURIComponent(storeId)}`, { headers, signal: request.signal });
      if (!storeResponse.ok) return json({ ok: false, error: "تعذر تحميل الصيدلية" }, storeResponse.status);
      const storeBody = await storeResponse.json() as { data?: { store?: { type?: string } } };
      if (storeBody.data?.store?.type !== "pharmacy") return json({ ok: false, error: "الروشتة تُرفق بطلب صيدلية فقط" }, 400);
      const uploaded = await fetch(`${UPSTREAM}/customer/prescriptions`, { method: "POST", headers, body: JSON.stringify({ storeId, image }), signal: request.signal });
      if (uploaded.status === 404 || uploaded.status === 405) return json({ ok: false, error: "إرسال الروشتة للصيدلية لسه مش متفعّل. الصورة موجودة هنا ولم يتم إرسال الطلب." }, 503);
      const body = await uploaded.json().catch(() => null) as { ok?: boolean; message?: string; error?: string; data?: { id?: string; _id?: string; prescriptionId?: string } } | null;
      if (!uploaded.ok || body?.ok === false) return json({ ok: false, error: "تعذر رفع الروشتة للصيدلية. حاول تاني، طلبك لم يُرسل." }, uploaded.status >= 400 ? uploaded.status : 502);
      const id = body?.data?.prescriptionId ?? body?.data?.id ?? body?.data?._id;
      if (!id) return json({ ok: false, error: "لم يؤكد السيرفر حفظ الروشتة. طلبك لم يُرسل." }, 502);
      return json({ ok: true, data: { id } });
    } catch {
      return json({ ok: false, error: "تعذر الاتصال لإرسال الروشتة، الصورة ما زالت مع الطلب هنا" }, 502);
    }
  } } },
});
