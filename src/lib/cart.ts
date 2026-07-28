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
  /** key of the most recently added item (for highlight/undo) */
  lastAddedKey?: string | null;
  lastAddedAt?: number | null;
}

interface LastAdd {
  key: string;
  quantity: number;
  previousQuantity: number | null; // null => item did not exist before
  storeSnapshot: CartState | null; // full snapshot when the cart was replaced
}

let lastAdd: LastAdd | null = null;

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
    // hydrate from localStorage on mount (survives reloads, logout & re-login)
    const loaded = load();
    if (loaded !== state) {
      state = loaded;
      emit();
    }
    // keep other tabs in sync
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY) return;
      state = load();
      emit();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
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
    const before: CartState = { ...state, items: [...state.items] };
    let replaced = false;
    // If switching stores, clear cart
    if (state.storeId && state.storeId !== storeId) {
      state = { storeId, items: [] };
      replaced = true;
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
    const key = keyFor(newItem);
    const idx = state.items.findIndex((i) => keyFor(i) === key);
    if (idx >= 0) {
      lastAdd = {
        key,
        quantity,
        previousQuantity: state.items[idx].quantity,
        storeSnapshot: replaced ? before : null,
      };
      state.items[idx] = {
        ...state.items[idx],
        quantity: state.items[idx].quantity + quantity,
      };
    } else {
      lastAdd = { key, quantity, previousQuantity: null, storeSnapshot: replaced ? before : null };
      state.items = [...state.items, newItem];
    }
    state.lastAddedKey = key;
    state.lastAddedAt = Date.now();
    persist();
    emit();
  },
  /** Reverts the most recent addItem call (used by the toast "undo" action). */
  undoLastAdd() {
    if (!lastAdd) return false;
    const { key, previousQuantity, storeSnapshot } = lastAdd;
    if (storeSnapshot) {
      state = { ...storeSnapshot, lastAddedKey: null, lastAddedAt: null };
    } else if (previousQuantity === null) {
      state = {
        ...state,
        items: state.items.filter((i) => keyFor(i) !== key),
        lastAddedKey: null,
        lastAddedAt: null,
      };
      if (state.items.length === 0) state.storeId = null;
    } else {
      state = {
        ...state,
        items: state.items.map((i) =>
          keyFor(i) === key ? { ...i, quantity: previousQuantity } : i
        ),
        lastAddedKey: null,
        lastAddedAt: null,
      };
    }
    lastAdd = null;
    persist();
    emit();
    return true;
  },
  clearHighlight() {
    if (!state.lastAddedKey) return;
    state = { ...state, lastAddedKey: null, lastAddedAt: null };
    persist();
    emit();
  },
  keyOf(item: { productId: string; selectedOptions: string[] }) {
    return keyFor(item);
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
    lastAdd = null;
    state = { storeId: null, items: [], lastAddedKey: null, lastAddedAt: null };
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
