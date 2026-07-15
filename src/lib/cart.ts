import { useEffect, useSyncExternalStore } from "react";
import type { Product } from "./types";

export interface CartItem {
  productId: string;
  storeId: string;
  name: string;
  price: number; // unit price in piasters (base only; options extra recorded)
  quantity: number;
  image?: string;
  selectedOptions: string[];
  extraPrice: number; // per unit extra from options in piasters
}

interface CartState {
  storeId: string | null;
  items: CartItem[];
}

const KEY = "aho.cart.v1";
let state: CartState = { storeId: null, items: [] };
const listeners = new Set<() => void>();

function load(): CartState {
  if (typeof window === "undefined") return { storeId: null, items: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { storeId: null, items: [] };
    return JSON.parse(raw) as CartState;
  } catch {
    return { storeId: null, items: [] };
  }
}

function persist() {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(state));
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function getSnapshot() {
  return state;
}
function getServerSnapshot(): CartState {
  return { storeId: null, items: [] };
}

export function useCart() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    // hydrate from localStorage on mount
    const loaded = load();
    if (loaded !== state) {
      state = loaded;
      emit();
    }
  }, []);
  return s;
}

function keyFor(item: {
  productId: string;
  selectedOptions: string[];
}) {
  return `${item.productId}::${[...item.selectedOptions].sort().join("|")}`;
}

export const cartActions = {
  addItem(storeId: string, product: Product, quantity: number, selectedOptions: string[], extraPrice: number) {
    // If switching stores, clear cart
    if (state.storeId && state.storeId !== storeId) {
      state = { storeId, items: [] };
    } else if (!state.storeId) {
      state = { storeId, items: [] };
    }
    const newItem: CartItem = {
      productId: product._id,
      storeId,
      name: product.name,
      price: product.price,
      quantity,
      image: product.image,
      selectedOptions,
      extraPrice,
    };
    const idx = state.items.findIndex(
      (i) => keyFor(i) === keyFor(newItem)
    );
    if (idx >= 0) {
      state.items[idx] = {
        ...state.items[idx],
        quantity: state.items[idx].quantity + quantity,
      };
    } else {
      state.items = [...state.items, newItem];
    }
    persist();
    emit();
  },
  updateQty(index: number, quantity: number) {
    if (quantity <= 0) {
      state.items = state.items.filter((_, i) => i !== index);
    } else {
      state.items = state.items.map((it, i) =>
        i === index ? { ...it, quantity } : it
      );
    }
    if (state.items.length === 0) state.storeId = null;
    persist();
    emit();
  },
  clear() {
    state = { storeId: null, items: [] };
    persist();
    emit();
  },
};

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce(
    (sum, i) => sum + (i.price + i.extraPrice) * i.quantity,
    0
  );
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((s, i) => s + i.quantity, 0);
}
