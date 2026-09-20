import { useSyncExternalStore } from "react";
import type { Address, Store, Zone } from "@/lib/types";
import { plusDeliveryBenefit, type PlusSubscription } from "@/lib/plus";
import {
  MAX_DELIVERY_KM,
  distanceKm,
  hubOfZone,
  tierForKm,
  zoneEntry,
  type DeliveryTierId,
} from "@/lib/zones";


/** ---------- selected delivery address (persisted) ---------- */

const KEY = "aho_selected_address";
let selected: string | null = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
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
    () => null,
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
  /** المسافة التقريبية بين المتجر والعنوان (كم) حسب خطة الهَبّات. */
  distanceKm: number | null;
  /** نطاق التوصيل: عجلة / سريع / عادي / رسوم أعلى / تحويل لهَب تاني. */
  tierId: DeliveryTierId | null;
  tierName: string | null;
  /** الهَب اللي بيخدم عنوان العميل. */
  hubName: string | null;
  /** أكبر من 25 كم = خارج نطاق الخدمة. */
  outOfRange: boolean;
  /** رسوم التوصيل قبل خصم AHO Plus. */
  feeBeforePlus: number;
  /** قيمة خصم اشتراك AHO Plus على التوصيل. */
  plusDiscount: number;
  /** الحد الأدنى للطلب علشان يستحق توصيل Plus المجاني (0 لو مش مشترك). */
  plusMinSubtotal: number;
  /** الفاضل على الحد الأدنى لتفعيل توصيل Plus المجاني. */
  plusRemaining: number;
}

interface EstimateInput {
  store?: Pick<Store, "deliveryFee" | "etaMinutes" | "zoneId"> | null;
  address?: Address | null;
  /** subtotal after discount, in piasters */
  subtotal?: number;
  /** اشتراك AHO Plus الحالي — بيعفي رسوم التوصيل فوق حد معيّن. */
  plus?: PlusSubscription | null;
}

/**
 * حساب رسوم ووقت التوصيل على مستوى الجمهورية:
 * 2 كم عجلة · 5 كم سريع · 10 كم عادي · 15 كم رسوم أعلى · 25 كم تحويل هَب ·
 * 80 كم بين المدن · 300 كم بين المحافظات · لحد 1200 كم شحن لكل مصر.
 */
export function estimateDelivery({
  store,
  address,
  subtotal = 0,
  plus = null,
}: EstimateInput): DeliveryEstimate {
  const baseFee = store?.deliveryFee ?? 0;
  const baseEta = store?.etaMinutes ?? 0;

  const storeZone = zoneIdOf(store?.zoneId);
  const addrZone = zoneIdOf(address?.zoneId);
  const hasAddress = !!address;
  const sameZone = !!storeZone && !!addrZone && storeZone === addrZone;
  const hub = hubOfZone(addrZone);

  const km = hasAddress ? distanceKm(storeZone, addrZone) : null;
  const tier = km == null ? null : tierForKm(km);
  const outOfRange = km != null && km > MAX_DELIVERY_KM;

  let fee = baseFee;
  let zoneSurcharge = 0;
  let etaMin = baseEta || 30;
  let etaMax = etaMin + 15;
  let note = "اختر عنوان التوصيل لحساب الرسوم والوقت بدقة";

  if (outOfRange) {
    note = `العنوان خارج نطاق الخدمة (أكثر من ${MAX_DELIVERY_KM} كم)`;
  } else if (tier) {
    fee = Math.max(baseFee, tier.fee);
    zoneSurcharge = Math.max(0, fee - baseFee);
    etaMin = Math.max(baseEta, tier.etaMin);
    etaMax = Math.max(etaMin + 10, tier.etaMax);
    note = tier.note;
    if (tier.id === "handover") {
      note += ` · تحويل من هَب ${hubOfZone(storeZone)?.nameAr ?? ""} لأقرب هَب`;
    }
    if (km != null) note += ` · ~${Math.round(km)} كم`;

    // خصم مسافة للطلبات الكبيرة
    if (subtotal >= 30000 && zoneSurcharge > 0) {
      const cut = Math.round(zoneSurcharge / 2);
      zoneSurcharge -= cut;
      fee -= cut;
      note += " · خصم 50% على الرسوم الإضافية لطلبك الكبير";
    }
  } else if (hasAddress) {
    zoneSurcharge = 500;
    fee = baseFee + zoneSurcharge;
    etaMax = etaMin + 20;
    note = "تقدير مبدئي — منطقة المتجر غير محددة";
  }

  const benefit = plusDeliveryBenefit({ sub: plus, subtotal, deliveryFee: fee });
  const feeBeforePlus = fee;
  if (benefit.discount > 0 && !outOfRange) {
    fee = Math.max(0, fee - benefit.discount);
    note += fee === 0 ? " · توصيل مجاني مع AHO Plus" : " · خصم AHO Plus على التوصيل";
  }

  const tax = Math.round(fee * VAT_RATE);

  return {
    fee,
    feeBeforePlus,
    plusDiscount: outOfRange ? 0 : benefit.discount,
    plusMinSubtotal: benefit.minSubtotal,
    plusRemaining: benefit.remaining,
    baseFee,
    zoneSurcharge,
    tax,
    etaMin,
    etaMax,
    sameZone,
    hasAddress,
    zoneName: zoneNameOf(address?.zoneId) ?? zoneEntry(addrZone)?.nameAr ?? null,
    note,
    distanceKm: km,
    tierId: tier?.id ?? null,
    tierName: tier?.nameAr ?? null,
    hubName: hub?.nameAr ?? null,
    outOfRange,
  };
}


export function formatEta(e: DeliveryEstimate) {
  return `${e.etaMin}–${e.etaMax} دقيقة`;
}
