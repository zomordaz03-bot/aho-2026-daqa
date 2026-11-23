import { useSyncExternalStore } from "react";
import { KEYS, getJSON, setJSON, storage, onAccountChange } from "./storage";
import type { Product, Store } from "./types";
import type { PrescriptionPhoto } from "./prescription-attachment";

export type CartLine = {
  key: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  options?: string[];
};

/** One store's basket. Each basket is checked out as its own order. */
export type CartState = {
  storeId: string | null;
  storeName: string | null;
  deliveryFee: number;
  lines: CartLine[];
  prescription?: PrescriptionPhoto;
};

/**
 * "اطلب من أكتر من متجر": the customer can fill baskets from several stores at
 * once. Every store is delivered as a separate order with its own delivery
 * fee (that is the extra cost of the service). `cart.get()` / `useCart()`
 * return the basket currently open for checkout, so single-store screens
 * keep working unchanged.
 */
type MultiCart = { activeStoreId: string | null; baskets: CartState[] };

const EMPTY: CartState = { storeId: null, storeName: null, deliveryFee: 0, lines: [] };
const MULTI_KEY = "cart.v3";

/** Restores product baskets without restoring sensitive prescription photos. */
export function restoreBaskets(saved: MultiCart | null): MultiCart {
  const baskets = (saved?.baskets ?? []).filter((b) => b.storeId && b.lines?.length).map(({ prescription, ...basket }) => basket);
  const activeStoreId = baskets.some((b) => b.storeId === saved?.activeStoreId) ? saved?.activeStoreId ?? null : baskets[0]?.storeId ?? null;
  return { activeStoreId, baskets };
}

function load(): MultiCart {
  const saved = getJSON<MultiCart>(MULTI_KEY);
  if (saved?.baskets) return restoreBaskets(saved);
  // One-time migration from the single-store cart.
  const legacy = getJSON<CartState>(KEYS.cart);
  if (legacy?.storeId && legacy.lines?.length) {
    storage.delete(KEYS.cart);
    const migrated = restoreBaskets({ activeStoreId: legacy.storeId, baskets: [legacy] });
    setJSON(MULTI_KEY, migrated);
    return migrated;
  }
  return { activeStoreId: null, baskets: [] };
}

let multi: MultiCart = load();
let active: CartState = pickActive(multi);
const listeners = new Set<() => void>();
onAccountChange(() => {
  multi = load();
  active = pickActive(multi);
  listeners.forEach((listener) => listener());
});

function pickActive(m: MultiCart): CartState {
  return m.baskets.find((b) => b.storeId === m.activeStoreId) ?? m.baskets[0] ?? EMPTY;
}

function commit(next: MultiCart) {
  const baskets = next.baskets.filter((b) => b.storeId && (b.lines.length > 0 || b.prescription));
  const activeStoreId = baskets.some((b) => b.storeId === next.activeStoreId)
    ? next.activeStoreId
    : (baskets[0]?.storeId ?? null);
  multi = { activeStoreId, baskets };
  active = pickActive(multi);
  setJSON(MULTI_KEY, { ...multi, baskets: multi.baskets.filter((b) => b.lines.length).map(({ prescription, ...basket }) => basket) });
  listeners.forEach((l) => l());
}

function replaceBasket(basket: CartState) {
  const others = multi.baskets.filter((b) => b.storeId !== basket.storeId);
  commit({ activeStoreId: basket.storeId, baskets: [...others, basket] });
}

export const cart = {
  attachPrescription(store: Pick<Store, "_id" | "name" | "deliveryFee">, prescription: PrescriptionPhoto) {
    const existing = multi.baskets.find((b) => b.storeId === store._id);
    replaceBasket({ storeId: store._id, storeName: store.name, deliveryFee: store.deliveryFee ?? 0, lines: [], ...existing, prescription });
  },
  removePrescription() {
    if (active.storeId) replaceBasket({ ...active, prescription: undefined });
  },
  get: () => active,
  getAll: () => multi,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Empties the open basket only; the next store's basket becomes active. */
  clear() {
    commit({ ...multi, baskets: multi.baskets.filter((b) => b.storeId !== active.storeId) });
  },
  /** Empties one store's basket. */
  clearStore(storeId: string) {
    commit({ ...multi, baskets: multi.baskets.filter((b) => b.storeId !== storeId) });
  },
  /** Empties every basket (sign-out, "replace basket"). */
  clearAll() {
    commit({ activeStoreId: null, baskets: [] });
  },
  setActive(storeId: string) {
    commit({ ...multi, activeStoreId: storeId });
  },
  /** True when adding from this store would open an extra basket. */
  isOtherStore(storeId: string) {
    return multi.baskets.length > 0 && !multi.baskets.some((b) => b.storeId === storeId);
  },
  add(
    store: Pick<Store, "_id" | "name" | "deliveryFee">,
    product: Product,
    quantity = 1,
    options: string[] = [],
    extra = 0,
  ) {
    const key = `${product._id}:${options.join("|")}`;
    const current = multi.baskets.find((b) => b.storeId === store._id);
    const lines = current ? [...current.lines] : [];
    const existing = lines.findIndex((l) => l.key === key);
    if (existing >= 0) {
      lines[existing] = { ...lines[existing], quantity: lines[existing].quantity + quantity };
    } else {
      lines.push({
        key,
        productId: product._id,
        name: product.name,
        price: product.price + extra,
        quantity,
        image: product.image,
        options,
      });
    }
    replaceBasket({
      storeId: store._id,
      storeName: store.name,
      deliveryFee: store.deliveryFee ?? 0,
      prescription: current?.prescription,
      lines,
    });
  },
  setQuantity(key: string, quantity: number) {
    if (!active.storeId) return;
    const lines = active.lines
      .map((l) => (l.key === key ? { ...l, quantity } : l))
      .filter((l) => l.quantity > 0);
    replaceBasket({ ...active, lines });
  },
  remove(key: string) {
    cart.setQuantity(key, 0);
  },
};

export function cartSubtotal(s: CartState) {
  return s.lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
}

export function cartCount(s: CartState) {
  return s.lines.reduce((sum, l) => sum + l.quantity, 0);
}

/** Basket currently open for checkout. */
export function useCart(): CartState {
  return useSyncExternalStore(cart.subscribe, cart.get, cart.get);
}

/** Every store basket (for the multi-store strip and badges). */
export function useAllBaskets(): MultiCart {
  return useSyncExternalStore(cart.subscribe, cart.getAll, cart.getAll);
}

/** Items across all baskets — used for the cart badge. */
export function totalCount(m: MultiCart) {
  return m.baskets.reduce((sum, b) => sum + cartCount(b), 0);
}
