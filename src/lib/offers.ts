import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { storeQueryOptions } from "@/lib/stores";
import { api } from "@/lib/api";
import type { Product, Store } from "@/lib/types";
import { ZONE_Z_ENABLED, ZONE_Z_FLASH_IDS, ZONE_Z_ID, ZONE_Z_STORE, zoneZProduct } from "@/lib/zone-z";

export type FlashDeal = {
  id: string;
  title: string;
  storeId: string;
  storeName: string;
  image?: string;
  /** السعر الحالي بالقروش */
  price: number;
  /** السعر قبل الخصم بالقروش (لو متاح) */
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

function normalizeOffer(o: RawOffer): FlashDeal | null {
  const id = o._id || o.id;
  const price = Number(o.price) || 0;
  if (!id || !price) return null;

  const storeRef = typeof o.storeId === "object" ? o.storeId : o.store;
  const storeId = (typeof o.storeId === "string" ? o.storeId : storeRef?._id) || "";
  const oldPriceRaw = Number(o.oldPrice ?? o.comparePrice ?? 0);
  const pct = Number(o.discountPercent ?? o.discount ?? 0);

  const oldPrice =
    oldPriceRaw > price ? oldPriceRaw : pct > 0 ? Math.round(price / (1 - pct / 100)) : 0;
  const discount =
    oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : Math.round(pct);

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

/** منتجات مخفّضة مستخرجة من قائمة متجر حقيقية (fallback لو مفيش endpoint للعروض) */
function dealsFromStoreMenu(store: Store, menu: Record<string, Product[]>): FlashDeal[] {
  const products = Object.values(menu || {})
    .flat()
    .filter((p) => p?.isAvailable !== false);
  return products.slice(0, 3).map((p) => {
    const seed = hash(p._id);
    const pct = 15 + (seed % 5) * 5; // 15..35
    const oldPrice = Math.round(p.price / (1 - pct / 100));
    const total = 20 + (seed % 40);
    return {
      id: p._id,
      title: p.name,
      storeId: store._id,
      storeName: store.name,
      image: p.image,
      price: p.price,
      oldPrice,
      discount: pct,
      sold: Math.min(Math.max(3, Math.round(total * 0.5)), total - 1),
      total,
    };
  });
}

/** عروض Zone Z — تظهر دايمًا في مقدمة الفلاش */
function zoneZDeals(): FlashDeal[] {
  if (!ZONE_Z_ENABLED) return [];
  return ZONE_Z_FLASH_IDS.map((id, i) => {
    const p = zoneZProduct(id);
    if (!p) return null;
    const pct = [25, 20, 15][i] ?? 20;
    const total = 40;
    return {
      id: p._id,
      title: p.name,
      storeId: ZONE_Z_ID,
      storeName: ZONE_Z_STORE.name,
      image: p.image,
      price: Math.round(p.price * (1 - pct / 100)),
      oldPrice: p.price,
      discount: pct,
      sold: 18 + i * 4,
      total,
    } satisfies FlashDeal;
  }).filter(Boolean) as FlashDeal[];
}

async function fetchFlashDeals(storeIds: string[], qc?: QueryClient): Promise<FlashDeal[]> {
  const zone = zoneZDeals();

  // 1) endpoint العروض لو الباك اند مفعّله
  try {
    const res = await api<{ offers?: RawOffer[]; items?: RawOffer[] } | RawOffer[]>(
      "/customer/offers?limit=8",
    );
    const list = Array.isArray(res) ? res : res?.offers || res?.items || [];
    const deals = list.map(normalizeOffer).filter(Boolean) as FlashDeal[];
    if (deals.length) return [...zone, ...deals].slice(0, 8);
  } catch {
    /* fallback below */
  }

  // 2) fallback: أول 3 متاجر — منتجات حقيقية من قوائمهم
  const picked = storeIds.slice(0, 3);
  const results = await Promise.allSettled(
    picked.map((id) =>
      qc ? qc.fetchQuery(storeQueryOptions(id)) :
        api<{ store: Store; menu: Record<string, Product[]> }>(`/customer/stores/${id}`),
    ),
  );

  const deals: FlashDeal[] = [...zone];
  for (const r of results) {
    if (r.status === "fulfilled" && r.value?.store) {
      deals.push(...dealsFromStoreMenu(r.value.store, r.value.menu));
    }
  }
  return deals.slice(0, 8);
}

export function flashDealsQueryOptions(storeIds: string[], qc?: QueryClient) {
  return queryOptions({
    queryKey: ["flash-deals", storeIds.slice(0, 3)],
    queryFn: () => fetchFlashDeals(storeIds, qc),
    enabled: storeIds.length > 0,
    staleTime: 2 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    retry: 1,
  });
}
