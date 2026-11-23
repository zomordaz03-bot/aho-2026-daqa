import { useSyncExternalStore } from "react";
import { ACCOUNT_CLEARED_EVENT } from "./account-data";

export type FavoriteStore = {
  id: string;
  name: string;
  type?: string;
  logo?: string;
  cover?: string;
  addedAt: number;
};

export type FavoriteProduct = {
  id: string;
  storeId: string;
  name: string;
  price: number;
  image?: string;
  addedAt: number;
};

type FavState = { stores: FavoriteStore[]; products: FavoriteProduct[] };

const KEY = "aho.favorites.v1";
const EMPTY: FavState = { stores: [], products: [] };

let state: FavState = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") window.addEventListener(ACCOUNT_CLEARED_EVENT, () => {
  state = EMPTY;
  listeners.forEach((listener) => listener());
});

function read(): FavState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<FavState>;
    return { stores: parsed.stores ?? [], products: parsed.products ?? [] };
  } catch {
    return EMPTY;
  }
}

function commit(next: FavState) {
  state = next;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore quota errors */
    }
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true;
    state = read();
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        state = read();
        listeners.forEach((fn) => fn());
      }
    };
    window.addEventListener("storage", onStorage);
  }
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useFavorites(): FavState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
}

export const favorites = {
  isStore(id: string) {
    return state.stores.some((s) => s.id === id);
  },
  isProduct(id: string) {
    return state.products.some((p) => p.id === id);
  },
  toggleStore(store: Omit<FavoriteStore, "addedAt">) {
    const exists = state.stores.some((s) => s.id === store.id);
    commit({
      ...state,
      stores: exists
        ? state.stores.filter((s) => s.id !== store.id)
        : [{ ...store, addedAt: Date.now() }, ...state.stores],
    });
    return !exists;
  },
  toggleProduct(product: Omit<FavoriteProduct, "addedAt">) {
    const exists = state.products.some((p) => p.id === product.id);
    commit({
      ...state,
      products: exists
        ? state.products.filter((p) => p.id !== product.id)
        : [{ ...product, addedAt: Date.now() }, ...state.products],
    });
    return !exists;
  },
  clear() {
    commit(EMPTY);
  },
};
