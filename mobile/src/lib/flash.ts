import { api } from "./api";
import { storesRepo } from "./repository";
import type { Product } from "./types";

/** Offers come only from the official API or genuinely discounted store products. */
export type FlashDeal = {
  id: string;
  title: string;
  storeId: string;
  storeName: string;
  image?: string;
  price: number;
  oldPrice: number;
  discount: number;
  /** Real server values, or zero when the server does not provide them. */
  sold: number;
  total: number;
  endsAt?: string;
};

export type RawOffer = {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  image?: string;
  price?: number;
  oldPrice?: number;
  comparePrice?: number;
  discountPercent?: number;
  discount?: number;
  sold?: number;
  stock?: number;
  quantity?: number;
  endsAt?: string;
  storeId?: string | { _id?: string; name?: string };
  store?: { _id?: string; name?: string };
};

const nonNegative = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
};

export function normalizeOffer(o: RawOffer): FlashDeal | null {
  const id = o._id || o.id;
  const price = Number(o.price);
  if (!id || !Number.isSafeInteger(price) || price <= 0) return null;
  const storeRef = typeof o.storeId === "object" ? o.storeId : o.store;
  const storeId = (typeof o.storeId === "string" ? o.storeId : storeRef?._id) || "";
  if (!storeId) return null;

  const oldRaw = Number(o.oldPrice ?? o.comparePrice ?? 0);
  const rawPercent = Number(o.discountPercent ?? o.discount ?? 0);
  const percent = Number.isFinite(rawPercent) && rawPercent > 0 && rawPercent < 100 ? rawPercent : 0;
  const oldPrice = Number.isSafeInteger(oldRaw) && oldRaw > price
    ? oldRaw
    : percent > 0
      ? Math.round(price / (1 - percent / 100))
      : 0;
  const discount = oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
  if (discount <= 0) return null;

  return {
    id,
    title: o.name || o.title || "عرض",
    storeId,
    storeName: storeRef?.name || "",
    image: o.image,
    price,
    oldPrice,
    discount,
    sold: nonNegative(o.sold),
    total: nonNegative(o.stock ?? o.quantity),
    endsAt: o.endsAt,
  };
}

export function dealsFromProducts(storeId: string, storeName: string, products: Product[]): FlashDeal[] {
  return products
    .filter((p) => p?.isAvailable !== false)
    .map((p) => normalizeOffer({ ...p, storeId: { _id: storeId, name: storeName } }))
    .filter((deal): deal is FlashDeal => deal !== null)
    .slice(0, 3);
}

export async function fetchFlashDeals(storeIds: string[], loadStore = storesRepo.detail): Promise<FlashDeal[]> {
  try {
    const res = await api<{ offers?: RawOffer[]; items?: RawOffer[] } | RawOffer[]>("/customer/offers?limit=8");
    const list = Array.isArray(res) ? res : res?.offers || res?.items || [];
    const deals = list.map(normalizeOffer).filter((deal): deal is FlashDeal => deal !== null);
    if (deals.length) return deals.slice(0, 8);
  } catch {
    /* Fall back to genuine discounted products in real store menus. */
  }
  const results = await Promise.allSettled(storeIds.slice(0, 3).map((id) => loadStore(id)));
  const deals: FlashDeal[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled" && result.value) {
      const storeId = result.value.store?._id ?? storeIds[index] ?? "";
      deals.push(...dealsFromProducts(storeId, result.value.store?.name ?? "", result.value.products ?? []));
    }
  });
  return deals.slice(0, 8);
}

/** A countdown exists only when the server supplies a future end date. */
export function nextDeadline(fromApi?: string, now = Date.now()): number | null {
  if (!fromApi) return null;
  const time = new Date(fromApi).getTime();
  return !Number.isNaN(time) && time > now ? time : null;
}
