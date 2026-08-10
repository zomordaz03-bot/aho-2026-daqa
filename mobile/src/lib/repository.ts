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

/**
 * Repository layer.
 *
 * Screens and query definitions never call `api()` directly for these
 * resources — they go through the repositories below, so response shapes
 * (array vs `{ items, total }`) and query-string building live in one place.
 */

export type Page<T> = { items: T[]; page: number; hasMore: boolean; total?: number };

type ListEnvelope<T> = { items?: T[]; total?: number; hasMore?: boolean } | T[];

function toList<T>(data: ListEnvelope<T>): { items: T[]; total?: number; hasMore?: boolean } {
  if (Array.isArray(data)) return { items: data };
  return { items: data.items ?? [], total: data.total, hasMore: data.hasMore };
}

function qs(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || value === "all") continue;
    search.set(key, String(value));
  }
  const out = search.toString();
  return out ? `?${out}` : "";
}

export type StoreFilters = {
  q?: string;
  type?: string;
  category?: string;
  zoneId?: string;
};

export const PAGE_SIZE = 12;

export const storesRepo = {
  async list(filters: StoreFilters = {}) {
    const data = await api<ListEnvelope<Store>>(
      `/customer/stores${qs({ ...filters, q: filters.q?.trim() })}`,
    );
    return toList(data).items;
  },

  /** Cursor-free, page-number pagination — matches the REST contract. */
  async page(filters: StoreFilters = {}, page = 1, limit = PAGE_SIZE): Promise<Page<Store>> {
    const data = await api<ListEnvelope<Store>>(
      `/customer/stores${qs({ ...filters, q: filters.q?.trim(), page, limit })}`,
    );
    const { items, total, hasMore } = toList(data);
    return {
      items,
      page,
      total,
      // Servers that ignore `page` return everything at once; a short page ends it.
      hasMore: hasMore ?? items.length >= limit,
    };
  },

  detail(id: string) {
    return api<{ store: Store; products?: Product[] }>(`/customer/stores/${id}`);
  },
};

export const ordersRepo = {
  async list() {
    return toList(await api<ListEnvelope<Order>>("/customer/orders")).items;
  },
  async page(page = 1, limit = PAGE_SIZE): Promise<Page<Order>> {
    const data = await api<ListEnvelope<Order>>(`/customer/orders${qs({ page, limit })}`);
    const { items, total, hasMore } = toList(data);
    return { items, page, total, hasMore: hasMore ?? items.length >= limit };
  },
  detail(id: string) {
    return api<Order>(`/customer/orders/${id}`);
  },
};

export const walletRepo = {
  summary() {
    return api<WalletSummary>("/customer/wallet");
  },
  async transactions() {
    return toList(await api<ListEnvelope<WalletTransaction>>("/customer/wallet/transactions"))
      .items;
  },
};

export const userRepo = {
  me() {
    return api<User>("/auth/me");
  },
};

export const zonesRepo = {
  async list() {
    return toList(await api<ListEnvelope<Zone>>("/zones")).items;
  },
};
