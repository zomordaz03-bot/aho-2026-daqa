import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import type {
  Order,
  Product,
  Store,
  User,
  WalletSummary,
  WalletTransaction,
  Zone,
} from "./types";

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

type StoreFilters = { q?: string; type?: string; category?: string; zoneId?: string };

export function storesQuery(f: StoreFilters = {}) {
  const params = new URLSearchParams();
  if (f.q?.trim()) params.set("q", f.q.trim());
  if (f.type && f.type !== "all") params.set("type", f.type);
  if (f.category) params.set("category", f.category);
  if (f.zoneId) params.set("zoneId", f.zoneId);
  const qs = params.toString();

  return queryOptions({
    queryKey: ["stores", f.q ?? "", f.type ?? "all", f.category ?? "", f.zoneId ?? ""],
    queryFn: async () => {
      const data = await api<{ items?: Store[] } | Store[]>(
        `/customer/stores${qs ? `?${qs}` : ""}`,
      );
      return Array.isArray(data) ? data : (data.items ?? []);
    },
    staleTime: 60_000,
  });
}

export function storeQuery(id: string) {
  return queryOptions({
    queryKey: ["store", id],
    queryFn: () =>
      api<{ store: Store; products?: Product[] }>(`/customer/stores/${id}`),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}

export function meQuery() {
  return queryOptions({
    queryKey: ["me"],
    queryFn: () => api<User>("/auth/me"),
    retry: false,
    staleTime: 30_000,
  });
}

export function ordersQuery() {
  return queryOptions({
    queryKey: ["orders"],
    queryFn: async () => {
      const data = await api<{ items?: Order[] } | Order[]>("/customer/orders");
      return Array.isArray(data) ? data : (data.items ?? []);
    },
    staleTime: 15_000,
  });
}

export function orderTrackQuery(id: string) {
  return queryOptions({
    queryKey: ["order", id, "track"],
    queryFn: () => api<Order>(`/customer/orders/${id}`),
    enabled: Boolean(id),
    refetchInterval: 10_000,
  });
}

export function walletQuery() {
  return queryOptions({
    queryKey: ["wallet"],
    queryFn: () => api<WalletSummary>("/customer/wallet"),
    staleTime: 20_000,
  });
}

export function walletTxQuery() {
  return queryOptions({
    queryKey: ["wallet", "transactions"],
    queryFn: async () => {
      const data = await api<{ items?: WalletTransaction[] } | WalletTransaction[]>(
        "/customer/wallet/transactions",
      );
      return Array.isArray(data) ? data : (data.items ?? []);
    },
    staleTime: 20_000,
  });
}

export function zonesQuery() {
  return queryOptions({
    queryKey: ["zones"],
    queryFn: async () => {
      const data = await api<{ items?: Zone[] } | Zone[]>("/zones");
      return Array.isArray(data) ? data : (data.items ?? []);
    },
    staleTime: 10 * 60_000,
  });
}
