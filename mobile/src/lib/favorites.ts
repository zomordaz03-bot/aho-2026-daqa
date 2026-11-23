import { useSyncExternalStore } from "react";
import { KEYS, getJSON, setJSON, onAccountChange, accountGeneration } from "./storage";
import { auth } from "./api";
import { favoritesRepo } from "./repository";

type FavState = { stores: string[]; products: string[] };

let state: FavState = getJSON<FavState>(KEYS.favorites) ?? { stores: [], products: [] };
const listeners = new Set<() => void>();
onAccountChange(() => {
  state = { stores: [], products: [] };
  listeners.forEach((listener) => listener());
});

function commit(next: FavState) {
  state = next;
  setJSON(KEYS.favorites, next);
  listeners.forEach((l) => l());
  // Push in the background; failures are ignored (local wins).
  if (auth.isAuthenticated) void favoritesRepo.sync(next);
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

/**
 * Best-effort two-way sync with the backend.
 *
 * Local MMKV state stays the source of truth (favorites must work offline);
 * the server copy is merged in on launch and pushed after every toggle.
 */
export async function syncFavorites() {
  if (!auth.isAuthenticated) return;
  const generation = accountGeneration();
  const remote = await favoritesRepo.pull();
  if (generation !== accountGeneration()) return;
  if (remote) {
    const merge = (a: string[] = [], b: string[] = []) => Array.from(new Set([...a, ...b]));
    commit({
      stores: merge(state.stores, remote.stores),
      products: merge(state.products, remote.products),
    });
  }
  favoritesRepo.sync(state);
}
