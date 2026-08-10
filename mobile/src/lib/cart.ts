import { useSyncExternalStore } from "react";
import { KEYS, getJSON, setJSON } from "./storage";
import type { Product, Store } from "./types";

export type CartLine = {
  key: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  options?: string[];
};

export type CartState = {
  storeId: string | null;
  storeName: string | null;
  deliveryFee: number;
  lines: CartLine[];
};

const EMPTY: CartState = { storeId: null, storeName: null, deliveryFee: 0, lines: [] };

let state: CartState = getJSON<CartState>(KEYS.cart) ?? EMPTY;
const listeners = new Set<() => void>();

function commit(next: CartState) {
  state = next;
  setJSON(KEYS.cart, next);
  listeners.forEach((l) => l());
}

export const cart = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  clear() {
    commit(EMPTY);
  },
  add(
    store: Pick<Store, "_id" | "name" | "deliveryFee">,
    product: Product,
    quantity = 1,
    options: string[] = [],
    extra = 0,
  ) {
    const key = `${product._id}:${options.join("|")}`;
    const sameStore = state.storeId === store._id;
    const lines = sameStore ? [...state.lines] : [];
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
    commit({
      storeId: store._id,
      storeName: store.name,
      deliveryFee: store.deliveryFee ?? 0,
      lines,
    });
  },
  setQuantity(key: string, quantity: number) {
    const lines = state.lines
      .map((l) => (l.key === key ? { ...l, quantity } : l))
      .filter((l) => l.quantity > 0);
    commit(lines.length ? { ...state, lines } : EMPTY);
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

export function useCart(): CartState {
  return useSyncExternalStore(cart.subscribe, cart.get, cart.get);
}
