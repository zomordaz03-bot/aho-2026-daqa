import { api } from "./api";
import { storesRepo } from "./repository";
import type { Product } from "./types";

/** Same flash-deal model and sources as the website (offers endpoint, then real store menus). */
export type FlashDeal = {
  id: string;
  title: string;
  storeId: string;
  storeName: string;
  image?: string;
  price: number;
  oldPrice: number;
  discount: number;
  sold: number;
  total: number;
  endsAt?: string;
};

type RawOffer = {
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

function hash(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

export function normalizeOffer(o: RawOffer): FlashDeal | null {
  const id = o._id || o.id;
  const price = Number(o.price) || 0;
  if (!id || !price) return null;
  const storeRef = typeof o.storeId === "object" ? o.storeId : o.store;
  const storeId = (typeof o.storeId === "string" ? o.storeId : storeRef?._id) || "";
  const oldRaw = Number(o.oldPrice ?? o.comparePrice ?? 0);
  const pct = Number(o.discountPercent ?? o.discount ?? 0);
  const oldPrice = oldRaw > price ? oldRaw : pct > 0 ? Math.round(price / (1 - pct / 100)) : 0;
  const discount = oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : Math.round(pct);
  const total = Number(o.stock ?? o.quantity ?? 0) || 20 + (hash(id) % 40);
  const sold = Math.min(Number(o.sold ?? 0) || Math.max(3, Math.round(total * 0.45)), total - 1);
  return {
    id,
    title: o.name || o.title || "عرض",
    storeId,
    storeName: storeRef?.name || "",
    image: o.image,
    price,
    oldPrice: oldPrice || price,
    discount: discount > 0 ? discount : 0,
    sold,
    total,
    endsAt: o.endsAt,
  };
}

function dealsFromProducts(storeId: string, storeName: string, products: Product[]): FlashDeal[] {
  return products
    .filter((p) => p?.isAvailable !== false && p.price > 0)
    .slice(0, 3)
    .map((p) => {
      const seed = hash(p._id);
      const pct = 15 + (seed % 5) * 5;
      const total = 20 + (seed % 40);
      return {
        id: p._id,
        title: p.name,
        storeId,
        storeName,
        image: p.image,
        price: p.price,
        oldPrice: Math.round(p.price / (1 - pct / 100)),
        discount: pct,
        sold: Math.min(Math.max(3, Math.round(total * 0.5)), total - 1),
        total,
      };
    });
}

export async function fetchFlashDeals(storeIds: string[], loadStore = storesRepo.detail): Promise<FlashDeal[]> {
  try {
    const res = await api<{ offers?: RawOffer[]; items?: RawOffer[] } | RawOffer[]>("/customer/offers?limit=8");
    const list = Array.isArray(res) ? res : res?.offers || res?.items || [];
    const deals = list.map(normalizeOffer).filter(Boolean) as FlashDeal[];
    if (deals.length) return deals.slice(0, 8);
  } catch {
    /* fall back to store menus */
  }
  const results = await Promise.allSettled(storeIds.slice(0, 3).map((id) => loadStore(id)));
  const deals: FlashDeal[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled" && r.value) {
      deals.push(...dealsFromProducts(storeIds[i], r.value.store?.name ?? "", r.value.products ?? []));
    }
  });
  return deals.slice(0, 8);
}

/** Deal end: the API date if given, otherwise the next 3-hour boundary. */
export function nextDeadline(fromApi?: string, now = Date.now()): number {
  if (fromApi) {
    const t = new Date(fromApi).getTime();
    if (!Number.isNaN(t) && t > now) return t;
  }
  const end = new Date(now);
  end.setHours(Math.floor(end.getHours() / 3) * 3 + 3, 0, 0, 0);
  return end.getTime();
}
