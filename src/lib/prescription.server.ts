// Prescription reading (server-only): sends the photo + pharmacy catalogue to
// the AI gateway and returns the medicines it found, matched to products.
const GATEWAY = "https://ai.gateway.lovable.dev/v1/responses";
const MODEL = "openai/gpt-6-astra";

export type CatalogItem = { id: string; name: string };
export type RxItem = {
  name: string;
  dose: string | null;
  quantity: number;
  productId: string | null;
};

export class AiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["isPrescription", "items"],
  properties: {
    isPrescription: { type: "boolean" },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "dose", "quantity", "productId"],
        properties: {
          name: { type: "string" },
          dose: { type: ["string", "null"] },
          quantity: { type: "integer" },
          productId: { type: ["string", "null"] },
        },
      },
    },
  },
};

const INSTRUCTIONS = `أنت صيدلي مصري خبير في قراءة الروشتات المكتوبة بخط اليد أو المطبوعة.
اقرأ صورة الروشتة واستخرج كل دواء مكتوب فيها: الاسم التجاري (بالإنجليزي غالبًا)، والتركيز/الجرعة إن وُجدت، والكمية (عدد العلب، افتراضيًا 1).
بعدها طابق كل دواء مع قائمة منتجات الصيدلية المرفقة (id | name). لو في منتج بنفس الاسم التجاري والتركيز أو قريب جدًا منه حط الـ id بتاعه في productId، ولو مفيش حط null. ممنوع تخترع id مش موجود في القائمة.
لو الصورة مش روشتة خلي isPrescription = false و items فاضية.`;

/** Keeps only ids that exist in the catalogue and sane quantities. */
export function sanitizeItems(raw: unknown, catalog: CatalogItem[]): RxItem[] {
  const ids = new Set(catalog.map((c) => c.id));
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => ({
      name: String(r.name ?? "").trim().slice(0, 120),
      dose: r.dose ? String(r.dose).slice(0, 60) : null,
      quantity: Math.min(10, Math.max(1, Math.round(Number(r.quantity) || 1))),
      productId: typeof r.productId === "string" && ids.has(r.productId) ? r.productId : null,
    }))
    .filter((r) => r.name.length > 0)
    .slice(0, 30);
}

export async function readPrescription(
  imageDataUrl: string,
  catalog: CatalogItem[],
  signal?: AbortSignal,
): Promise<{ isPrescription: boolean; items: RxItem[] }> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new AiError("خدمة قراءة الروشتات مش متاحة حاليًا", 500);

  const list = catalog
    .slice(0, 400)
    .map((c) => `${c.id} | ${c.name}`)
    .join("\n");

  const res = await fetch(GATEWAY, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      "Lovable-API-Key": key,
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: MODEL,
      stream: true,
      store: false,
      reasoning: { effort: "low" },
      instructions: INSTRUCTIONS,
      text: { format: { type: "json_schema", name: "prescription", strict: true, schema: SCHEMA } },
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: `منتجات الصيدلية:\n${list || "(القائمة فاضية)"}` },
            { type: "input_image", image_url: imageDataUrl },
          ],
        },
      ],
    }),
  });

  if (!res.ok || !res.body) {
    const t = await res.text().catch(() => "");
    console.error("prescription AI failed", res.status, t.slice(0, 300));
    if (res.status === 429) throw new AiError("ضغط كبير على الخدمة، جرّب كمان شوية", 429);
    if (res.status === 402) throw new AiError("الخدمة متوقفة مؤقتًا", 402);
    throw new AiError("تعذر قراءة الروشتة، جرّب صورة أوضح", res.status >= 500 ? 502 : 400);
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const ev = JSON.parse(payload) as { type?: string; delta?: string };
        if (ev.type === "response.output_text.delta" && ev.delta) text += ev.delta;
        if (ev.type === "response.failed" || ev.type === "error")
          throw new AiError("تعذر قراءة الروشتة، جرّب صورة أوضح", 502);
      } catch (e) {
        if (e instanceof AiError) throw e;
      }
    }
  }

  try {
    const parsed = JSON.parse(text) as { isPrescription?: boolean; items?: unknown };
    return { isPrescription: !!parsed.isPrescription, items: sanitizeItems(parsed.items, catalog) };
  } catch {
    throw new AiError("تعذر قراءة الروشتة، جرّب صورة أوضح", 502);
  }
}
