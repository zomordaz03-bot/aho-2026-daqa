import { infiniteQueryOptions, queryOptions, type QueryClient } from "@tanstack/react-query";
import { readCache } from "./cache";
import type { Store, Product } from "./types";
import {
  categoriesRepo,
  ordersRepo,
  productsRepo,
  referralRepo,
  reviewsRepo,
  storesRepo,
  storesCacheKey,
  userRepo,
  walletRepo,
  zonesRepo,
  type StoreFilters,
} from "./repository";

export { APP_CATEGORIES } from "./categories";

const storeKey = (f: StoreFilters) =>
  [f.q ?? "", f.type ?? "all", f.category ?? "", f.zoneId ?? ""] as const;

export function storesQuery(f: StoreFilters = {}) {
  return queryOptions({
    queryKey: ["stores", ...storeKey(f)],
    queryFn: () => storesRepo.list(f),
    initialData: () => readCache<Store[]>(storesCacheKey(f))?.value,
    initialDataUpdatedAt: () => readCache<Store[]>(storesCacheKey(f))?.savedAt,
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
    initialData: () => readCache<{ store: Store; products: Product[] }>(`store.${id}`)?.value,
    initialDataUpdatedAt: () => readCache(`store.${id}`)?.savedAt,
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}

/** Search only store-list caches, never walk unrelated orders, baskets or messages. */
export function findCachedStore(qc: QueryClient, id: string): Store | undefined {
  const detail = qc.getQueryData<{ store: Store }>(["store", id]);
  if (detail?.store) return detail.store;
  for (const [, data] of qc.getQueriesData<Store[] | { pages: { items: Store[] }[] }>({ queryKey: ["stores"] })) {
    const items = Array.isArray(data) ? data : data?.pages.flatMap((page) => page.items);
    const store = items?.find((item) => item._id === id);
    if (store) return store;
  }
  return undefined;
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
    refetchInterval: (q) => (q.state.data && ["delivered", "cancelled"].includes(String(q.state.data.status)) ? false : 15_000),
    refetchIntervalInBackground: false,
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
    staleTime: 15 * 60_000,
  });
}

export function categoriesQuery() {
  return queryOptions({
    queryKey: ["categories"],
    queryFn: () => categoriesRepo.list(),
    staleTime: 10 * 60_000,
  });
}

export function storeProductsQuery(storeId: string, category?: string) {
  return queryOptions({
    queryKey: ["products", storeId, category ?? ""],
    queryFn: () => productsRepo.byStore(storeId, category),
    enabled: Boolean(storeId),
    staleTime: 60_000,
  });
}

export function productSearchQuery(q: string) {
  return queryOptions({
    queryKey: ["products", "search", q.trim()],
    queryFn: () => productsRepo.search(q),
    enabled: q.trim().length > 1,
    staleTime: 30_000,
  });
}

export function storeReviewsQuery(storeId: string) {
  return queryOptions({
    queryKey: ["reviews", storeId],
    queryFn: () => reviewsRepo.byStore(storeId),
    enabled: Boolean(storeId),
    staleTime: 60_000,
  });
}

export function storeRatingQuery(storeId: string) {
  return queryOptions({
    queryKey: ["reviews", storeId, "summary"],
    queryFn: () => reviewsRepo.summary(storeId),
    enabled: Boolean(storeId),
    staleTime: 60_000,
  });
}

export function orderReviewQuery(orderId: string) {
  return queryOptions({
    queryKey: ["reviews", "order", orderId],
    queryFn: () => reviewsRepo.forOrder(orderId),
    enabled: Boolean(orderId),
    staleTime: 60_000,
  });
}

export function referralQuery() {
  return queryOptions({
    queryKey: ["referrals"],
    queryFn: () => referralRepo.summary(),
    staleTime: 5 * 60_000,
  });
}
