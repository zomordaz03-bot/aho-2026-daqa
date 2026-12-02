import { api } from "./api";
import { orderPaymentRequest } from "./native-security";
import { cached } from "./cache";
import { flattenZones } from "./zones";
import { registerNames } from "./names";
import { APP_CATEGORIES } from "./categories";
import type {
  Category,
  Order,
  Product,
  RatingSummary,
  ReferralSummary,
  Review,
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
 * (array vs `{ items, total }`), query-string building and the offline
 * read-through cache live in one place.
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

registerNames(APP_CATEGORIES.map((c) => [c.name, c.nameEn]));

export const PAGE_SIZE = 12;

export function storesCacheKey(filters: StoreFilters = {}) {
  const { q, ...rest } = filters;
  return `stores${qs({ ...rest, search: q?.trim() })}`;
}

export const storesRepo = {
  async list(filters: StoreFilters = {}) {
    const { q, ...rest } = filters;
    const key = storesCacheKey(filters);
    return cached(
      key,
      async () =>
        toList(
          await api<ListEnvelope<Store>>(`/customer/stores${qs({ ...rest, search: q?.trim() })}`),
        ).items,
    );
  },

  /** Cursor-free, page-number pagination — matches the REST contract. */
  async page(filters: StoreFilters = {}, page = 1, limit = PAGE_SIZE): Promise<Page<Store>> {
    const { q, ...rest } = filters;
    const data = await api<ListEnvelope<Store>>(
      `/customer/stores${qs({ ...rest, search: q?.trim(), page, limit })}`,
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
    return cached(`store.${id}`, async () => {
      const data = await api<{
        store: Store;
        products?: Product[];
        menu?: Record<string, Product[]>;
      }>(`/customer/stores/${id}`);
      // The backend groups items by category under `menu`; flatten it.
      let products = data.products ?? [];
      if (!products.length && data.menu) {
        products = Object.entries(data.menu).flatMap(([cat, list]) =>
          (list ?? []).map((p) => ({ ...p, category: p.category ?? cat })),
        );
      }
      // An explicit empty catalogue is complete; only legacy responses need another request.
      if (data.products === undefined && data.menu === undefined) {
        try {
          products = toList(
            await api<ListEnvelope<Product>>(`/customer/stores/${id}/products`),
          ).items;
        } catch {
          /* keep empty */
        }
      }
      return { store: data.store, products };
    });
  },
};

export const categoriesRepo = {
  /**
   * The backend catalogue when it exists, otherwise the curated built-in list
   * so category browsing never renders empty.
   */
  async list(): Promise<Category[]> {
    try {
      const data = await api<ListEnvelope<Category>>("/customer/categories");
      const { items } = toList(data);
      registerNames(items.map((c) => [c.name, c.nameEn]));
      if (items.length) return items;
    } catch {
      /* fall through to the built-in catalogue */
    }
    return APP_CATEGORIES.map((c) => ({ ...c }));
  },
};

export const productsRepo = {
  async byStore(storeId: string, category?: string) {
    const path = `/customer/stores/${storeId}/products${qs({ category })}`;
    return cached(path, async () => toList(await api<ListEnvelope<Product>>(path)).items);
  },

  async detail(storeId: string, productId: string): Promise<Product | null> {
    try {
      return await api<Product>(`/customer/stores/${storeId}/products/${productId}`);
    } catch {
      // Older backends only expose products through the store payload.
      const { products } = await storesRepo.detail(storeId);
      return products?.find((p) => p._id === productId) ?? null;
    }
  },

  /** Global product search used by the search tab. */
  async search(q: string, limit = 20): Promise<Product[]> {
    const term = q.trim();
    if (!term) return [];
    try {
      return toList(await api<ListEnvelope<Product>>(`/customer/products${qs({ search: term, limit })}`))
        .items;
    } catch {
      return [];
    }
  },
};

export type OrderQuote = {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tax?: number;
  vat?: number;
  tip?: number;
  total: number;
  etaMinutes?: number;
  currency?: string;
  coupon?: { applied: boolean; code?: string; discount?: number };
  plus?: { applied: boolean; plan?: string; deliveryDiscount?: number };
  warnings?: string[];
  unavailableItems?: { productId: string; name?: string }[];
};

export const ordersRepo = {
  /** Authoritative pricing — the server owns VAT, fees, discounts and total. */
  async quote(input: {
    storeId: string;
    addressId?: string;
    fulfillment?: "delivery" | "pickup";
    couponCode?: string;
    paymentMethod?: string;
    tip?: number;
    /** اشتراك AHO Plus الفعّال — الباك اند بيطبّق التوصيل المجاني في التسعير. */
    plus?: { plan: "single" | "family" };
    items: { productId: string; quantity: number; selectedOptions?: string[] }[];
  }): Promise<OrderQuote> {
    const raw = await api<OrderQuote>("/customer/orders/quote", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { ...raw, tax: raw.tax ?? raw.vat ?? 0, unavailableItems: raw.unavailableItems ?? [] };
  },
  /** Customer decision on an item the courier reported unavailable; the server recalculates totals and refunds. */
  async resolveUnavailable(orderId: string, itemId: string, input: { action: "remove" | "replace"; note?: string }) {
    return api<Order>(`/customer/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(itemId)}/resolve`, {
      method: "POST",
      body: JSON.stringify(input),
      headers: { "Idempotency-Key": `resolve:${orderId}:${itemId}:${input.action}` },
    });
  },
  async list() {
    return cached(
      "orders",
      async () => toList(await api<ListEnvelope<Order>>("/customer/orders")).items,
    );
  },

  async page(page = 1, limit = PAGE_SIZE): Promise<Page<Order>> {
    const data = await api<ListEnvelope<Order>>(`/customer/orders${qs({ page, limit })}`);
    const { items, total, hasMore } = toList(data);
    return { items, page, total, hasMore: hasMore ?? items.length >= limit };
  },
  detail(id: string) {
    return api<Order>(`/customer/orders/${id}`);
  },
  /** Single source of truth for the payment endpoint (POST …/pay, contract 2026-08-11). */
  pay(id: string, body: { status?: string; method?: string; amount?: number; tip?: number }) {
    const request = orderPaymentRequest(id, body);
    return api<Order>(request.path, {
      method: request.method,
      headers: request.headers,
      body: JSON.stringify(request.body),
    });
  },
  cancel(id: string, reason?: string) {
    return api<Order>(`/customer/orders/${id}/cancel`, {
      method: "POST",
      headers: { "Idempotency-Key": `cancel-${id}` },
      body: JSON.stringify({ cancelReason: reason }),
    });
  },
};

export const reviewsRepo = {
  async byStore(storeId: string): Promise<Review[]> {
    const path = `/customer/stores/${storeId}/reviews`;
    try {
      return toList(await api<ListEnvelope<Review>>(path)).items;
    } catch {
      return [];
    }
  },

  async summary(storeId: string): Promise<RatingSummary | null> {
    try {
      return await api<RatingSummary>(`/customer/stores/${storeId}/reviews/summary`);
    } catch {
      const items = await reviewsRepo.byStore(storeId);
      if (!items.length) return null;
      const total = items.reduce((sum, r) => sum + (r.rating || 0), 0);
      const breakdown: Record<string, number> = {};
      for (const r of items) breakdown[String(r.rating)] = (breakdown[String(r.rating)] ?? 0) + 1;
      return { average: total / items.length, count: items.length, breakdown };
    }
  },

  /** Rating an order also rates its store and (optionally) the rider. */
  submit(input: { orderId: string; rating: number; comment?: string; riderRating?: number }) {
    return api<Review>(`/customer/orders/${input.orderId}/review`, {
      method: "POST",
      body: JSON.stringify({
        rating: input.rating,
        comment: input.comment,
        riderRating: input.riderRating,
      }),
    });
  },

  async forOrder(orderId: string): Promise<Review | null> {
    try {
      return await api<Review>(`/customer/orders/${orderId}/review`);
    } catch {
      return null;
    }
  },
};

export const referralRepo = {
  async summary(): Promise<ReferralSummary | null> {
    try {
      return await api<ReferralSummary>("/customer/referral");
    } catch {
      return null;
    }
  },
  redeem(code: string) {
    return api<{ reward?: number; message?: string }>("/customer/referrals/redeem", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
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
  topup(amount: number, method: "card" | "voucher" = "card") {
    return api<WalletTransaction>("/customer/wallet/topup", {
      method: "POST",
      body: JSON.stringify({ amount, method }),
    });
  },
};

export const userRepo = {
  me() {
    return api<User>("/auth/me");
  },
  updateProfile(patch: { name?: string; email?: string }) {
    return api<User>("/auth/me", { method: "PATCH", body: JSON.stringify(patch) });
  },
};

export const favoritesRepo = {
  /** Best-effort server mirror; local MMKV state stays the source of truth. */
  async sync(payload: { stores: string[]; products: string[] }) {
    try {
      await api("/customer/favorites", { method: "PUT", body: JSON.stringify(payload) });
      return true;
    } catch {
      return false;
    }
  },
  async pull(): Promise<{ stores: string[]; products: string[] } | null> {
    try {
      return await api<{ stores: string[]; products: string[] }>("/customer/favorites");
    } catch {
      return null;
    }
  },
};

export const zonesRepo = {
  async list() {
    // The server groups areas by governorate ({ governorateAr, zones: [...] });
    // older builds treated the groups as areas, so no area had an id and saving
    // an address always failed. Flatten to one list of real areas.
    // Availability cannot fall back to yesterday's open zones when the dashboard closes them.
    const zones = flattenZones(toList(await api<ListEnvelope<unknown>>("/customer/zones")).items);
    registerNames(zones.map((z) => [z.nameAr, z.nameEn]));
    return zones;
  },
};
