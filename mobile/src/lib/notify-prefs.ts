import { useSyncExternalStore } from "react";
import { getJSON, setJSON } from "./storage";
import { api } from "./api";
import type { OrderStatus } from "./types";

/**
 * Per-stage notification preferences, stored on the device (MMKV) and mirrored
 * to the backend on a best-effort basis so server-side pushes respect them too.
 */

export const NOTIFY_STAGES: { status: OrderStatus; ar: string; en: string; icon: string }[] = [
  { status: "accepted", ar: "تم قبول الطلب", en: "Order accepted", icon: "check-circle-outline" },
  { status: "preparing", ar: "الطلب بيتجهّز", en: "Preparing", icon: "chef-hat" },
  { status: "ready", ar: "جاهز للاستلام", en: "Ready for pickup", icon: "package-variant-closed" },
  { status: "assigned", ar: "تم تعيين كابتن", en: "Rider assigned", icon: "account-check-outline" },
  { status: "picked_up", ar: "الكابتن استلم الطلب", en: "Picked up", icon: "bag-checked" },
  { status: "on_the_way", ar: "الكابتن في الطريق", en: "On the way", icon: "motorbike" },
  { status: "arrived", ar: "الكابتن وصل", en: "Rider arrived", icon: "map-marker-check-outline" },
  { status: "delivered", ar: "تم التسليم", en: "Delivered", icon: "home-check-outline" },
  { status: "cancelled", ar: "تم إلغاء الطلب", en: "Cancelled", icon: "close-circle-outline" },
];

const KEY = "prefs.notify.stages";
const DEFAULT: OrderStatus[] = ["accepted", "assigned", "picked_up", "on_the_way", "arrived", "delivered", "cancelled"];

const listeners = new Set<() => void>();
let cache: OrderStatus[] | null = null;

function read(): OrderStatus[] {
  if (!cache) cache = getJSON<OrderStatus[]>(KEY) ?? DEFAULT;
  return cache;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getNotifyStages(): OrderStatus[] {
  return read();
}

/** True when the user wants a notification for this order stage. */
export function shouldNotify(status?: string | null): boolean {
  if (!status) return true;
  return read().includes(status as OrderStatus);
}

export function setNotifyStages(stages: OrderStatus[]) {
  cache = stages;
  setJSON(KEY, stages);
  listeners.forEach((l) => l());
  // Optional backend mirror — silently ignored when unsupported.
  api("/customer/notification-preferences", {
    method: "PUT",
    body: JSON.stringify({ orderStages: stages }),
  }).catch(() => {});
}

export function toggleNotifyStage(status: OrderStatus) {
  const current = read();
  setNotifyStages(
    current.includes(status) ? current.filter((s) => s !== status) : [...current, status],
  );
}

export function useNotifyStages() {
  const stages = useSyncExternalStore(subscribe, read, read);
  return { stages, toggle: toggleNotifyStage, setStages: setNotifyStages, all: NOTIFY_STAGES };
}
