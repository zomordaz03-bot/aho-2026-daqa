import { useSyncExternalStore } from "react";
import type { Address, Store, Zone } from "@/lib/types";

/** ---------- selected delivery address (persisted) ---------- */

const KEY = "aho_selected_address";
let selected: string | null =
  typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export const addressSelection = {
  set(id: string | null) {
    selected = id;
    if (typeof window !== "undefined") {
      if (id) localStorage.setItem(KEY, id);
      else localStorage.removeItem(KEY);
    }
    emit();
  },
  get: () => selected,
};

export function useSelectedAddressId(): string | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => selected,
    () => null
  );
}

/** ---------- dynamic delivery estimate ---------- */

export const VAT_RATE = 0.14; // ضريبة القيمة المضافة على خدمة التوصيل

export function zoneIdOf(v: string | Zone | undefined | null): string | null {
  if (!v) return null;
  return typeof v === "string" ? v : v._id;
}

export function zoneNameOf(v: string | Zone | undefined | null): string | null {
  return v && typeof v === "object" ? v.nameAr : null;
}

export interface DeliveryEstimate {
  fee: number; // piasters
  baseFee: number;
  zoneSurcharge: number;
  tax: number; // VAT on delivery fee
  etaMin: number;
  etaMax: number;
  sameZone: boolean;
  hasAddress: boolean;
  zoneName: string | null;
  note: string;
}

interface EstimateInput {
  store?: Pick<Store, "deliveryFee" | "etaMinutes" | "zoneId"> | null;
  address?: Address | null;
  /** subtotal after discount, in piasters */
  subtotal?: number;
}

/**
 * Estimate delivery fee + ETA from the store and the selected address zone.
 * Farther (different) zones cost more and take longer; big orders get a break.
 */
export function estimateDelivery({
  store,
  address,
  subtotal = 0,
}: EstimateInput): DeliveryEstimate {
  const baseFee = store?.deliveryFee ?? 0;
  const baseEta = store?.etaMinutes ?? 30;

  const storeZone = zoneIdOf(store?.zoneId);
  const addrZone = zoneIdOf(address?.zoneId);
  const hasAddress = !!address;
  const sameZone = !!storeZone && !!addrZone && storeZone === addrZone;

  let zoneSurcharge = 0;
  let etaExtra = 0;
  let note = "اختر عنوان التوصيل لحساب الرسوم والوقت بدقة";

  if (hasAddress) {
    if (sameZone) {
      zoneSurcharge = 0;
      etaExtra = 0;
      note = "المتجر في نفس الحي — أسرع توصيل وأقل رسوم";
    } else if (storeZone && addrZone) {
      zoneSurcharge = Math.round(baseFee * 0.5) + 1000; // +50% + 10 ج.م
      etaExtra = 15;
      note = "العنوان خارج حي المتجر — رسوم ووقت إضافي";
    } else {
      zoneSurcharge = 500; // 5 ج.م تقدير
      etaExtra = 10;
      note = "تقدير مبدئي — منطقة المتجر غير محددة";
    }

    // خصم مسافة للطلبات الكبيرة
    if (subtotal >= 30000 && zoneSurcharge > 0) {
      zoneSurcharge = Math.round(zoneSurcharge / 2);
      note += " · خصم 50% على الرسوم الإضافية لطلبك الكبير";
    }
  }

  const fee = baseFee + zoneSurcharge;
  const tax = Math.round(fee * VAT_RATE);

  return {
    fee,
    baseFee,
    zoneSurcharge,
    tax,
    etaMin: baseEta + etaExtra,
    etaMax: baseEta + etaExtra + 15,
    sameZone,
    hasAddress,
    zoneName: zoneNameOf(address?.zoneId),
    note,
  };
}

export function formatEta(e: DeliveryEstimate) {
  return `${e.etaMin}–${e.etaMax} دقيقة`;
}
