import { useSyncExternalStore } from "react";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import { KEYS, getJSON, setJSON, storage, onAccountChange } from "./storage";
import type { Address } from "./types";
import { addressUpdateRequest } from "../../../shared/address-write";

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
onAccountChange(() => selectionListeners.forEach((listener) => listener()));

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
    items.find((a) => a._id === selectedId) ?? items.find((a) => a.isDefault) ?? items[0] ?? null;
  return { address, selectedId, select: setSelectedAddressId };
}

export const addressesApi = {
  create: (input: AddressInput) =>
    api<Address>("/customer/addresses", { method: "POST", body: JSON.stringify(input) }),
  update: (id: string, input: AddressInput) => {
    const request = addressUpdateRequest(id, input);
    return api<Address>(request.path, request.options);
  },
  remove: (id: string) => api<void>(`/customer/addresses/${id}`, { method: "DELETE" }),
  setDefault: (id: string) => api<Address>(`/customer/addresses/${id}/default`, { method: "POST" }),
};

/** Normalises a free-text address line so near-identical entries collide. */
function normalize(text: string | undefined) {
  return (text ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function zoneOf(a: Address) {
  return typeof a.zoneId === "string" ? a.zoneId : (a.zoneId?._id ?? "");
}

/** Metres between two points (haversine) — used for duplicate pin detection. */
function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Finds an existing address that is effectively the same one:
 * identical label, identical street line in the same zone, or a map pin
 * within 40 metres of a saved pin.
 */
export function findDuplicateAddress(
  input: Partial<AddressInput>,
  list: Address[],
  ignoreId?: string,
): { address: Address; reason: "label" | "line" | "pin" } | null {
  const line = normalize(input.line1);
  const label = normalize(input.label);
  for (const a of list) {
    if (a._id === ignoreId) continue;
    if (label && normalize(a.label) === label) return { address: a, reason: "label" };
    if (line && normalize(a.line1) === line && zoneOf(a) === (input.zoneId ?? ""))
      return { address: a, reason: "line" };
    if (
      typeof input.lat === "number" &&
      typeof input.lng === "number" &&
      typeof a.lat === "number" &&
      typeof a.lng === "number" &&
      distanceM({ lat: input.lat, lng: input.lng }, { lat: a.lat, lng: a.lng }) < 40
    )
      return { address: a, reason: "pin" };
  }
  return null;
}

export function duplicateMessage(reason: "label" | "line" | "pin", name: string) {
  if (reason === "label") return `عندك عنوان بنفس الاسم «${name}» — غيّر الاسم المختصر.`;
  if (reason === "line") return `العنوان ده متسجّل قبل كده باسم «${name}» في نفس المنطقة.`;
  return `المكان اللي حددته على الخريطة قريب جدًا من عنوان «${name}» المحفوظ.`;
}

/** Client-side validation mirroring the backend rules. */
export function validateAddress(
  input: Partial<AddressInput>,
  existing: Address[] = [],
  ignoreId?: string,
) {
  const errors: Partial<Record<keyof AddressInput | "duplicate", string>> = {};
  const line1 = input.line1?.trim() ?? "";
  const label = input.label?.trim() ?? "";

  if (!line1) errors.line1 = "اكتب العنوان أو حرّك الدبوس على الخريطة";
  else if (line1.length < 8) errors.line1 = "العنوان قصير — اكتب الشارع ورقم العمارة والدور";
  else if (line1.length > 160) errors.line1 = "العنوان طويل جداً (160 حرف كحد أقصى)";
  else if (!/[\p{L}]/u.test(line1)) errors.line1 = "العنوان لازم يحتوي على حروف مش أرقام بس";

  if (label.length > 30) errors.label = "الاسم المختصر لازم يكون 30 حرف كحد أقصى";
  if ((input.line2?.trim().length ?? 0) > 160) errors.line2 = "العلامة المميزة طويلة جداً";
  if (!input.zoneId) errors.zoneId = "اختر المنطقة التابع ليها العنوان";

  if (typeof input.lat !== "number" || typeof input.lng !== "number")
    errors.lat = "حدد المكان على الخريطة";

  if (!errors.line1 && !errors.zoneId) {
    const dup = findDuplicateAddress(input, existing, ignoreId);
    if (dup)
      errors.duplicate = duplicateMessage(dup.reason, dup.address.label || dup.address.line1);
  }
  return errors;
}
