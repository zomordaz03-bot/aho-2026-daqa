import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { storeQueryOptions } from "@/lib/stores";
import { api } from "@/lib/api";
import type { Product, Store } from "@/lib/types";

export type FlashDeal = {
  id: string;
  title: string;
  storeId: string;
  storeName: string;
  image?: string;
  /** السعر الحالي بالقروش */
  price: number;
  /** السعر الحقيقي قبل الخصم بالقروش */
  oldPrice: number;
  discount: number;
  /** بيانات المخزون والمبيعات كما يرسلها الخادم، أو صفر عند غيابها. */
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

/** Accept only a genuine server-provided discount; never invent old prices or sales figures. */
export function normalizeOffer(o: RawOffer): FlashDeal | null {
  const id = o._id || o.id;
  const price = Number(o.price);
  if (!id || !Number.isSafeInteger(price) || price <= 0) return null;

  const storeRef = typeof o.storeId === "object" ? o.storeId : o.store;
  const storeId = (typeof o.storeId === "string" ? o.storeId : storeRef?._id) || "";
  if (!storeId) return null;

  const oldPriceRaw = Number(o.oldPrice ?? o.comparePrice ?? 0);
  const rawPercent = Number(o.discountPercent ?? o.discount ?? 0);
  const percent = Number.isFinite(rawPercent) && rawPercent > 0 && rawPercent < 100 ? rawPercent : 0;
  const oldPrice = Number.isSafeInteger(oldPriceRaw) && oldPriceRaw > price
    ? oldPriceRaw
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

/** Only products carrying a real discount in the store menu become offers. */
export function dealsFromStoreMenu(store: Store, menu: Record<string, Product[]>): FlashDeal[] {
  return Object.values(menu || {})
    .flat()
    .filter((p) => p?.isAvailable !== false)
    .map((p) => normalizeOffer({ ...p, storeId: { _id: store._id, name: store.name } }))
    .filter((deal): deal is FlashDeal => deal !== null)
    .slice(0, 3);
}

async function fetchFlashDeals(storeIds: string[], qc?: QueryClient): Promise<FlashDeal[]> {
  try {
    const res = await api<{ offers?: RawOffer[]; items?: RawOffer[] } | RawOffer[]>(
      "/customer/offers?limit=8",
    );
    const list = Array.isArray(res) ? res : res?.offers || res?.items || [];
    const deals = list.map(normalizeOffer).filter((deal): deal is FlashDeal => deal !== null);
    if (deals.length) return deals.slice(0, 8);
  } catch {
    /* Fall back to genuine discounted products in real store menus. */
  }

  const results = await Promise.allSettled(
    storeIds.slice(0, 3).map((id) =>
      qc ? qc.fetchQuery(storeQueryOptions(id)) :
        api<{ store: Store; menu: Record<string, Product[]> }>(`/customer/stores/${id}`),
    ),
  );

  const deals: FlashDeal[] = [];
  for (const result of results) {
    if (result.status === "fulfilled" && result.value?.store) {
      deals.push(...dealsFromStoreMenu(result.value.store, result.value.menu));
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
