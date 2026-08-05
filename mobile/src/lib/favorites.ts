import { useSyncExternalStore } from "react";
import { KEYS, getJSON, setJSON } from "./storage";

type FavState = { stores: string[]; products: string[] };

let state: FavState = getJSON<FavState>(KEYS.favorites) ?? { stores: [], products: [] };
const listeners = new Set<() => void>();

function commit(next: FavState) {
  state = next;
  setJSON(KEYS.favorites, next);
  listeners.forEach((l) => l());
}

function toggleIn(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export const favorites = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  toggleStore: (id: string) => commit({ ...state, stores: toggleIn(state.stores, id) }),
  toggleProduct: (id: string) => commit({ ...state, products: toggleIn(state.products, id) }),
};

export function useFavorites(): FavState {
  return useSyncExternalStore(favorites.subscribe, favorites.get, favorites.get);
}
