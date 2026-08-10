import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import {
  ordersRepo,
  storesRepo,
  userRepo,
  walletRepo,
  zonesRepo,
  type StoreFilters,
} from "./repository";

export const APP_CATEGORIES = [
  { id: "burger", name: "برجر", nameEn: "Burgers", emoji: "🍔", type: "restaurant" },
  { id: "pizza", name: "بيتزا", nameEn: "Pizza", emoji: "🍕", type: "restaurant" },
  { id: "chicken", name: "دجاج", nameEn: "Chicken", emoji: "🍗", type: "restaurant" },
  { id: "grill", name: "مشويات", nameEn: "Grills", emoji: "🥩", type: "restaurant" },
  { id: "seafood", name: "أسماك", nameEn: "Seafood", emoji: "🐟", type: "restaurant" },
  { id: "koshary", name: "كشري", nameEn: "Koshary", emoji: "🍚", type: "restaurant" },
  { id: "sweets", name: "حلويات", nameEn: "Desserts", emoji: "🍰", type: "bakery" },
  { id: "coffee", name: "قهوة", nameEn: "Coffee", emoji: "☕", type: "coffee" },
  { id: "grocery", name: "سوبر ماركت", nameEn: "Grocery", emoji: "🛒", type: "grocery" },
  { id: "pharmacy", name: "صيدليات", nameEn: "Pharmacy", emoji: "💊", type: "pharmacy" },
] as const;

const storeKey = (f: StoreFilters) =>
  [f.q ?? "", f.type ?? "all", f.category ?? "", f.zoneId ?? ""] as const;

export function storesQuery(f: StoreFilters = {}) {
  return queryOptions({
    queryKey: ["stores", ...storeKey(f)],
    queryFn: () => storesRepo.list(f),
    staleTime: 60_000,
  });
}

/** Paginated variant for long lists (search / browse-all). */
export function storesInfiniteQuery(f: StoreFilters = {}) {
  return infiniteQueryOptions({
    queryKey: ["stores", "paged", ...storeKey(f)],
    queryFn: ({ pageParam }) => storesRepo.page(f, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    staleTime: 60_000,
  });
}

export function storeQuery(id: string) {
  return queryOptions({
    queryKey: ["store", id],
    queryFn: () => storesRepo.detail(id),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}

export function meQuery() {
  return queryOptions({
    queryKey: ["me"],
    queryFn: () => userRepo.me(),
    retry: false,
    staleTime: 30_000,
  });
}

export function ordersQuery() {
  return queryOptions({
    queryKey: ["orders"],
    queryFn: () => ordersRepo.list(),
    staleTime: 15_000,
  });
}

export function orderTrackQuery(id: string) {
  return queryOptions({
    queryKey: ["order", id, "track"],
    queryFn: () => ordersRepo.detail(id),
    enabled: Boolean(id),
    refetchInterval: 10_000,
  });
}

export function walletQuery() {
  return queryOptions({
    queryKey: ["wallet"],
    queryFn: () => walletRepo.summary(),
    staleTime: 20_000,
  });
}

export function walletTxQuery() {
  return queryOptions({
    queryKey: ["wallet", "transactions"],
    queryFn: () => walletRepo.transactions(),
    staleTime: 20_000,
  });
}

export function zonesQuery() {
  return queryOptions({
    queryKey: ["zones"],
    queryFn: () => zonesRepo.list(),
    staleTime: 10 * 60_000,
  });
}
