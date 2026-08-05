import { useSyncExternalStore } from "react";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import { KEYS, getJSON, setJSON, storage } from "./storage";
import type { Address } from "./types";

export type AddressInput = {
  label?: string;
  line1: string;
  line2?: string;
  zoneId: string;
  isDefault?: boolean;
  lat?: number;
  lng?: number;
};

/** Offline copy of the address book so checkout works before the network answers. */
export function cachedAddresses(): Address[] {
  return getJSON<Address[]>(KEYS.addresses) ?? [];
}

export function cacheAddresses(items: Address[]) {
  setJSON(KEYS.addresses, items);
}

export function addressesQuery() {
  return queryOptions({
    queryKey: ["addresses"],
    queryFn: async () => {
      const data = await api<{ items?: Address[] } | Address[]>("/customer/addresses");
      const items = Array.isArray(data) ? data : (data.items ?? []);
      cacheAddresses(items);
      return items;
    },
    initialData: () => {
      const cached = cachedAddresses();
      return cached.length ? cached : undefined;
    },
    initialDataUpdatedAt: 0,
    staleTime: 30_000,
  });
}

/* ---- locally selected delivery address (survives restarts via MMKV) ---- */

const selectionListeners = new Set<() => void>();

export function getSelectedAddressId(): string | null {
  return storage.getString(KEYS.address) ?? null;
}

export function setSelectedAddressId(id: string | null) {
  if (id) storage.set(KEYS.address, id);
  else storage.delete(KEYS.address);
  selectionListeners.forEach((l) => l());
}

export function useSelectedAddress(list: Address[] | undefined) {
  const selectedId = useSyncExternalStore(
    (l) => {
      selectionListeners.add(l);
      return () => selectionListeners.delete(l);
    },
    getSelectedAddressId,
    getSelectedAddressId,
  );
  const items = list ?? [];
  const address =
    items.find((a) => a._id === selectedId) ??
    items.find((a) => a.isDefault) ??
    items[0] ??
    null;
  return { address, selectedId, select: setSelectedAddressId };
}


export const addressesApi = {
  create: (input: AddressInput) =>
    api<Address>("/customer/addresses", { method: "POST", body: JSON.stringify(input) }),
  update: (id: string, input: AddressInput) =>
    api<Address>(`/customer/addresses/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  remove: (id: string) => api<void>(`/customer/addresses/${id}`, { method: "DELETE" }),
  setDefault: (id: string) =>
    api<Address>(`/customer/addresses/${id}/default`, { method: "POST" }),
};

/** Client-side validation mirroring the backend rules. */
export function validateAddress(input: Partial<AddressInput>) {
  const errors: Partial<Record<keyof AddressInput, string>> = {};
  const line1 = input.line1?.trim() ?? "";
  if (line1.length < 5) errors.line1 = "اكتب العنوان بالتفصيل (5 أحرف على الأقل)";
  if (line1.length > 160) errors.line1 = "العنوان طويل جداً";
  if ((input.label?.trim().length ?? 0) > 30) errors.label = "الاسم المختصر طويل";
  if ((input.line2?.trim().length ?? 0) > 160) errors.line2 = "العلامة المميزة طويلة";
  if (!input.zoneId) errors.zoneId = "اختر المنطقة";
  return errors;
}
