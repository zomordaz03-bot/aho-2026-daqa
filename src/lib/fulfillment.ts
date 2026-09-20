/**
 * خدمة "اطلب واستلم بنفسك" (Pickup).
 *
 * العميل يحجز طلبه من المطعم/الماركت، المتجر يجهّزه، والعميل يعدي يستلمه بنفسه
 * من غير رسوم توصيل ومن غير مندوب. الاختيار محفوظ محليًا علشان يفضل ثابت بين
 * السلة وصفحة إتمام الطلب.
 */
import { useSyncExternalStore } from "react";
import type { Store } from "./types";

export type Fulfillment = "delivery" | "pickup";

const KEY = "aho.fulfillment.v1";
const listeners = new Set<() => void>();
let mode: Fulfillment = "delivery";
let hydrated = false;

function read(): Fulfillment {
  if (typeof window === "undefined") return "delivery";
  return localStorage.getItem(KEY) === "pickup" ? "pickup" : "delivery";
}

function emit() {
  listeners.forEach((l) => l());
}

export const fulfillmentActions = {
  set(next: Fulfillment) {
    mode = next;
    hydrated = true;
    if (typeof window !== "undefined") localStorage.setItem(KEY, next);
    emit();
  },
  reset() {
    fulfillmentActions.set("delivery");
  },
};

export function useFulfillment(): Fulfillment {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      if (!hydrated) {
        hydrated = true;
        mode = read();
      }
      return () => listeners.delete(cb);
    },
    () => {
      if (!hydrated) {
        hydrated = true;
        mode = read();
      }
      return mode;
    },
    () => "delivery" as Fulfillment,
  );
}

/** وقت تجهيز الطلب للاستلام — أسرع من التوصيل لأن مفيش طريق. */
export function pickupReadyMinutes(store?: Store | null): number {
  const eta = store?.etaMinutes ?? 30;
  return Math.max(10, Math.round(eta * 0.5));
}

/** كود استلام من 4 أرقام مشتق من رقم الطلب — العميل بيقوله للكاشير. */
export function pickupCode(orderId: string): string {
  let hash = 0;
  for (const ch of orderId) hash = (hash * 31 + ch.charCodeAt(0)) % 10000;
  return String(hash).padStart(4, "0");
}

/** عنوان المتجر لعرضه في بطاقة الاستلام. */
export function storeAddressLine(store?: Store | null): string | null {
  if (!store) return null;
  const zone =
    typeof store.zoneId === "object" && store.zoneId ? (store.zoneId as { nameAr?: string }).nameAr : undefined;
  const parts = [store.address, zone].filter(Boolean) as string[];
  return parts.length ? parts.join(" · ") : null;
}
