import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { api, ApiError, getAccessToken } from "@/lib/api";
import type { Store, Product } from "@/lib/types";
import { ZONE_Z_ENABLED, ZONE_Z_ID, ZONE_Z_STORE, ZONE_Z_MENU, zoneZMatches } from "@/lib/zone-z";

export function storeQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["store", id],
    queryFn: () => ZONE_Z_ENABLED && id === ZONE_Z_ID
      ? Promise.resolve({ store: ZONE_Z_STORE, menu: ZONE_Z_MENU })
      : api<{ store: Store; menu: Record<string, Product[]> }>(`/customer/stores/${id}`),
    staleTime: 60_000,
  });
}

/** A list card is a display-only preview, never a fresh/complete catalogue. */
export function findStorePreview(qc: QueryClient, id: string): Store | undefined {
  for (const [, data] of qc.getQueriesData<Store[]>({ queryKey: ["stores"] })) {
    const store = Array.isArray(data) ? data.find((s) => s._id === id) : undefined;
    if (store) return store;
  }
  return undefined;
}

export type StoreQueryParams = {
  zoneId?: string;
  type?: string;
  q?: string;
  category?: string;
};

export async function fetchStores(p: StoreQueryParams): Promise<Store[]> {
  const params = new URLSearchParams();
  if (p.zoneId) params.set("zoneId", p.zoneId);
  if (p.type && p.type !== "all") params.set("type", p.type);
  if (p.q?.trim()) params.set("q", p.q.trim());
  if (p.category) params.set("category", p.category);

  const token = getAccessToken();
  const res = await fetch(`/api/customer/stores?${params}`, {
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const body = (await res.json()) as {
    ok?: boolean;
    message?: string;
    error?: string;
    data?: { items?: Store[] };
  };
  if (!res.ok || body.ok === false) {
    throw new ApiError(body.message || body.error || "فشل تحميل المتاجر", res.status);
  }
  const items = (body.data?.items ?? []).filter((s) => s._id !== ZONE_Z_ID);
  // Zone Z — شريك مميّز يظهر أول القائمة (مخفي حاليًا)
  return ZONE_Z_ENABLED && zoneZMatches(p) ? [ZONE_Z_STORE, ...items] : items;
}

export function storesQueryOptions(p: StoreQueryParams) {
  return queryOptions({
    queryKey: ["stores", p.zoneId ?? null, p.type ?? "all", p.q ?? "", p.category ?? ""],
    queryFn: () => fetchStores(p),
    staleTime: 60_000,
  });
}

/** أقسام التطبيق — تُستخدم في شاشة الأقسام والبحث والمتاجر */
export const APP_CATEGORIES: ReadonlyArray<{
  id: string;
  name: string;
  nameEn: string;
  emoji: string;
  type: string;
}> = [
  { id: "burger", name: "برجر", nameEn: "Burgers", emoji: "🍔", type: "restaurant" },
  { id: "pizza", name: "بيتزا", nameEn: "Pizza", emoji: "🍕", type: "restaurant" },
  { id: "chicken", name: "دجاج", nameEn: "Chicken", emoji: "🍗", type: "restaurant" },
  { id: "grill", name: "مشويات", nameEn: "Grills", emoji: "🥩", type: "restaurant" },
  { id: "seafood", name: "أسماك", nameEn: "Seafood", emoji: "🐟", type: "restaurant" },
  { id: "koshary", name: "كشري", nameEn: "Koshary", emoji: "🍚", type: "restaurant" },
  { id: "sweets", name: "حلويات", nameEn: "Desserts", emoji: "🍰", type: "bakery" },
  { id: "bakery", name: "مخبوزات", nameEn: "Bakery", emoji: "🥖", type: "bakery" },
  { id: "coffee", name: "قهوة", nameEn: "Coffee", emoji: "☕", type: "coffee" },
  { id: "juice", name: "عصائر", nameEn: "Juices", emoji: "🥤", type: "coffee" },
  { id: "grocery", name: "سوبر ماركت", nameEn: "Groceries", emoji: "🛒", type: "grocery" },
  { id: "pharmacy", name: "صيدلية", nameEn: "Pharmacy", emoji: "💊", type: "pharmacy" },
];

export const STORE_TYPES: ReadonlyArray<{ value: string; label: string; emoji: string }> = [
  { value: "all", label: "الكل", emoji: "✨" },
  { value: "restaurant", label: "مطاعم", emoji: "🍽️" },
  { value: "grocery", label: "بقالة", emoji: "🛒" },
  { value: "pharmacy", label: "صيدلية", emoji: "💊" },
  { value: "bakery", label: "مخبز", emoji: "🥖" },
  { value: "coffee", label: "كافيه", emoji: "☕" },
  { value: "other", label: "أخرى", emoji: "🏬" },
];
