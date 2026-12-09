import { useEffect, useSyncExternalStore } from "react";
import type { Product } from "./types";
import type { PrescriptionPhoto } from "./prescription-attachment";
import { fetchRemoteCart, hasSession, pushRemoteCart } from "./cart-remote";
import { ACCOUNT_CLEARED_EVENT, browserAccountGeneration } from "./account-data";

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
  prescription?: PrescriptionPhoto;
  /** key of the most recently added item (for highlight/undo) */
  lastAddedKey?: string | null;
  lastAddedAt?: number | null;
  /** last local mutation time, used to reconcile with the server copy */
  updatedAt?: number;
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
if (typeof window !== "undefined") window.addEventListener(ACCOUNT_CLEARED_EVENT, () => {
  state = { storeId: null, items: [] };
  lastAdd = null;
  emit();
});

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
  const updatedAt = Date.now();
  state = { ...state, updatedAt };
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify({ ...state, prescription: undefined }));
  // write-through to the server so the cart survives logout / device change
  pushRemoteCart({ storeId: state.storeId, items: state.items, updatedAt });
}

/** Pulls the server cart and keeps whichever copy is newer. */
export async function syncCartFromServer() {
  if (typeof window === "undefined" || !hasSession() || state.prescription) return;
  const generation = browserAccountGeneration();
  const remote = await fetchRemoteCart();
  if (generation !== browserAccountGeneration()) return;
  if (!remote) {
    // first sync for this account: seed the server with the local cart
    if (state.items.length) {
      pushRemoteCart({ storeId: state.storeId, items: state.items, updatedAt: state.updatedAt });
    }
    return;
  }
  const localAt = state.updatedAt ?? 0;
  const remoteAt = remote.updatedAt ?? 0;
  if (remoteAt >= localAt) {
    state = {
      storeId: remote.storeId ?? null,
      items: (remote.items as CartItem[]) ?? [],
      lastAddedKey: null,
      lastAddedAt: null,
      updatedAt: remoteAt,
      prescription: remote.storeId === state.storeId ? state.prescription : undefined,
    };
    if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify({ ...state, prescription: undefined }));
    emit();
  } else {
    pushRemoteCart({ storeId: state.storeId, items: state.items, updatedAt: localAt });
  }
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
export const getCartSnapshot = getSnapshot;
function getServerSnapshot(): CartState {
  return { storeId: null, items: [] };
}

export function useCart() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    // hydrate from localStorage on mount (survives reloads, logout & re-login)
    const loaded = load();
    if (!state.prescription && loaded !== state) {
      state = { ...loaded, ...(state.prescription && state.storeId === loaded.storeId ? { prescription: state.prescription } : {}) };
      emit();
    }
    // keep other tabs in sync
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY) return;
      const next = load();
      state = { ...next, ...(next.storeId === state.storeId ? { prescription: state.prescription } : {}) };
      emit();
    };
    window.addEventListener("storage", onStorage);
    void syncCartFromServer();
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return s;
}

function keyFor(item: { productId: string; selectedOptions: string[] }) {
  return `${item.productId}::${[...item.selectedOptions].sort().join("|")}`;
}

export const cartActions = {
  attachPrescription(storeId: string, prescription: PrescriptionPhoto) {
    lastAdd = null;
    state = state.storeId === storeId ? { ...state, prescription } : { storeId, items: [], prescription };
    persist();
    emit();
  },
  removePrescription() {
    state = { ...state, prescription: undefined, storeId: state.items.length ? state.storeId : null };
    persist();
    emit();
  },
  addItem(
    storeId: string,
    product: Product,
    quantity: number,
    selectedOptions: string[],
    extraPrice: number,
  ) {
    const before: CartState = { ...state, items: [...state.items] };
    let replaced = false;
    let nextStoreId = state.storeId;
    let nextItems = state.items;
    let nextPrescription = state.prescription;
    // If switching stores, clear cart
    if (state.storeId && state.storeId !== storeId) {
      nextStoreId = storeId;
      nextItems = [];
      nextPrescription = undefined;
      replaced = true;
    } else if (!state.storeId) {
      nextStoreId = storeId;
      nextItems = [];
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
    const idx = nextItems.findIndex((i) => keyFor(i) === key);
    if (idx >= 0) {
      const existing = nextItems[idx]!;
      lastAdd = {
        key,
        quantity,
        previousQuantity: existing.quantity,
        storeSnapshot: replaced ? before : null,
      };
      nextItems = nextItems.map((it, i) =>
        i === idx ? { ...it, quantity: it.quantity + quantity } : it,
      );
    } else {
      lastAdd = { key, quantity, previousQuantity: null, storeSnapshot: replaced ? before : null };
      nextItems = [...nextItems, newItem];
    }
    state = {
      storeId: nextStoreId,
      items: nextItems,
      prescription: nextPrescription,
      lastAddedKey: key,
      lastAddedAt: Date.now(),
    };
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
      if (state.items.length === 0 && !state.prescription) state.storeId = null;
    } else {
      state = {
        ...state,
        items: state.items.map((i) =>
          keyFor(i) === key ? { ...i, quantity: previousQuantity } : i,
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
    const items =
      quantity <= 0
        ? state.items.filter((_, i) => i !== index)
        : state.items.map((it, i) => (i === index ? { ...it, quantity } : it));
    state = {
      ...state,
      items,
      storeId: items.length === 0 && !state.prescription ? null : state.storeId,
    };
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
  return items.reduce((sum, i) => sum + (i.price + i.extraPrice) * i.quantity, 0);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((s, i) => s + i.quantity, 0);
}
