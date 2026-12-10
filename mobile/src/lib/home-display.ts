import type { Address, Store, Zone } from "./types";

/** Stores named or flagged as test/demo never appear to customers on the home screen. */
export function isTestStore(store: Pick<Store, "name"> & Record<string, unknown>): boolean {
  const name = String(store.name ?? "");
  if (/تجريبي|تجريبى/.test(name) || /\b(test|demo)\b/i.test(name)) return true;
  return store.isTest === true || store.isDemo === true || store.test === true || store.demo === true;
}

/** First word of the customer's name for the greeting; null when unknown. */
export function firstName(name: string | null | undefined): string | null {
  const first = (name ?? "").trim().split(/\s+/)[0];
  return first ? first : null;
}

/** Text under "التوصيل إلى": label, else street, else area; null when nothing is known. */
export function addressLine(address: Address | null | undefined): string | null {
  if (!address) return null;
  const zone = typeof address.zoneId === "object" ? (address.zoneId as Zone) : null;
  const label = address.label?.trim();
  const street = address.line1?.trim();
  const area = zone?.nameAr?.trim();
  return label || street || area || null;
}
