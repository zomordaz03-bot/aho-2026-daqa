import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import type { Address } from "./types";

export type AddressInput = {
  label?: string;
  line1: string;
  line2?: string;
  zoneId: string;
  isDefault?: boolean;
};

export function addressesQuery() {
  return queryOptions({
    queryKey: ["addresses"],
    queryFn: async () => {
      const data = await api<{ items?: Address[] } | Address[]>("/customer/addresses");
      return Array.isArray(data) ? data : (data.items ?? []);
    },
    staleTime: 30_000,
  });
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
