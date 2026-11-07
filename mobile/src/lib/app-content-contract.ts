import type { FlashDeal } from "./flash";

export const PRODUCTION_API_URL = "https://www.aho-eg.com/api";
export const APP_CONTENT_URL = `${PRODUCTION_API_URL}/customer/app-content`;
export type ContentSection = "discover" | "launch_ad" | "featured_store" | "flash_deal";
export type ContentItem = {
  id: string;
  section: ContentSection;
  title: string;
  image: string | null;
  storeId: string | null;
  storeName: string | null;
  price: number | null;
  oldPrice: number | null;
  sortOrder: number;
};

const sections: ContentSection[] = ["discover", "launch_ad", "featured_store", "flash_deal"];
const text = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;
const piasters = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
const httpsImage = (value: unknown) => {
  const url = text(value);
  if (!url) return null;
  try { return new URL(url).protocol === "https:" ? url : null; } catch { return null; }
};

/** Normalize the public contract only; scheduling is owned by the server. */
export function parseAppContent(body: unknown): ContentItem[] {
  if (!body || typeof body !== "object" || !("ok" in body) || body.ok !== true || !("data" in body)) throw new Error("content unavailable");
  const data = body.data;
  if (!data || typeof data !== "object" || !("items" in data) || !Array.isArray(data.items)) throw new Error("invalid content response");
  const items: ContentItem[] = [];
  for (const raw of data.items) {
    if (!raw || typeof raw !== "object") continue;
    const id = text(raw.id);
    if (!id || !sections.includes(raw.section)) continue;
    const image = httpsImage(raw.imageUrl);
    const storeId = text(raw.storeId);
    const price = piasters(raw.pricePiasters);
    const oldPrice = piasters(raw.oldPricePiasters);
    if (raw.section === "featured_store" ? !storeId : !image) continue;
    if (raw.section === "flash_deal" && (!storeId || price === null || oldPrice === null || oldPrice < price)) continue;
    items.push({ id, section: raw.section, title: text(raw.title) ?? text(raw.storeName) ?? "", image, storeId, storeName: text(raw.storeName), price, oldPrice, sortOrder: typeof raw.sortOrder === "number" && Number.isFinite(raw.sortOrder) ? raw.sortOrder : 0 });
  }
  return items.sort((a, b) => a.sortOrder - b.sortOrder || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Public fetch never attaches credentials or rotates the customer's session. */
export async function fetchAppContent(fetcher: typeof fetch = fetch): Promise<ContentItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetcher(APP_CONTENT_URL, { headers: { Accept: "application/json" }, credentials: "omit", signal: controller.signal });
    if (!response.ok) throw new Error("content unavailable");
    return parseAppContent(await response.json());
  } finally { clearTimeout(timer); }
}

/** CMS rows advertise stores, not product IDs suitable for cart insertion. */
export function contentFlashDeals(items: ContentItem[]): FlashDeal[] {
  return items.filter((d) => d.section === "flash_deal").map((d) => ({
    id: `cms-${d.id}`, title: d.title, storeId: d.storeId ?? "", storeName: d.storeName ?? "", image: d.image ?? undefined,
    price: d.price ?? 0, oldPrice: d.oldPrice ?? d.price ?? 0,
    discount: d.oldPrice && d.price !== null && d.oldPrice > d.price ? Math.round((1 - d.price / d.oldPrice) * 100) : 0,
    sold: 0, total: 0,
  }));
}

export function createLaunchAdGate() {
  let shown = false;
  return { claim(videoDone: boolean, count: number) {
    if (shown || !videoDone || count === 0) return false;
    shown = true;
    return true;
  } };
}