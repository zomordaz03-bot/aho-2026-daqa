import { useEffect, useSyncExternalStore } from "react";

export interface Promo {
  code: string;
  /** percentage off the subtotal (0-100) */
  percent?: number;
  /** flat amount off the subtotal */
  amount?: number;
  /** free delivery */
  freeDelivery?: boolean;
  minSubtotal?: number;
  label: string;
}

const CODES: Promo[] = [
  { code: "AHO10", percent: 10, label: "خصم 10% على الطلب" },
  { code: "AHO25", percent: 25, minSubtotal: 20000, label: "خصم 25% للطلبات فوق 200 ج.م" },
  { code: "WELCOME", amount: 2000, label: "خصم 20 ج.م لأول طلب" },
  { code: "FREEDELIVERY", freeDelivery: true, label: "توصيل مجاني" },
];

const KEY = "aho_promo";

let applied: Promo | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function persist() {
  try {
    if (applied) localStorage.setItem(KEY, JSON.stringify(applied));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

function load(): Promo | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Promo) : null;
  } catch {
    return null;
  }
}

export const promoActions = {
  /** Local (offline) validation. Returns the promo or an error message in Arabic. */
  apply(code: string, subtotal: number): { ok: true; promo: Promo } | { ok: false; error: string } {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return { ok: false, error: "اكتب كود الخصم أولاً" };
    const found = CODES.find((c) => c.code === normalized);
    if (!found) return { ok: false, error: "كود الخصم غير صحيح" };
    if (found.minSubtotal && subtotal < found.minSubtotal)
      return {
        ok: false,
        error: `الكود يتطلب حد أدنى ${(found.minSubtotal / 100).toFixed(2)} ج.م`,
      };
    applied = found;
    persist();
    emit();
    return { ok: true, promo: found };
  },
  /**
   * Server-validated apply: dates, minimums and discount caps are enforced by
   * `/api/public/coupons/validate`. Falls back to local rules if offline.
   */
  async applyRemote(
    code: string,
    subtotal: number,
    deliveryFee = 0,
    storeId?: string | null,
  ): Promise<{ ok: true; promo: Promo } | { ok: false; error: string }> {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return { ok: false, error: "اكتب كود الخصم أولاً" };
    try {
      const res = await fetch("/api/public/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: normalized,
          subtotal,
          deliveryFee,
          storeId: storeId || undefined,
        }),
      });
      const body = (await res.json()) as
        | { ok: true; code: string; label: string; discount: number; freeDelivery: boolean }
        | { ok: false; error: string };
      if (!body.ok) return { ok: false, error: body.error || "كود الخصم غير صحيح" };
      const promo: Promo = {
        code: body.code,
        label: body.label,
        amount: body.discount > 0 ? body.discount : undefined,
        freeDelivery: body.freeDelivery,
      };
      applied = promo;
      persist();
      emit();
      return { ok: true, promo };
    } catch {
      return promoActions.apply(normalized, subtotal);
    }
  },
  remove() {
    applied = null;
    persist();
    emit();
  },
};

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function usePromo() {
  const p = useSyncExternalStore(
    subscribe,
    () => applied,
    () => null,
  );
  useEffect(() => {
    const loaded = load();
    if (loaded && !applied) {
      applied = loaded;
      emit();
    }
  }, []);
  return p;
}

/** Discount on the subtotal + whether delivery becomes free. */
export function promoDiscount(promo: Promo | null, subtotal: number, deliveryFee: number) {
  if (!promo) return { discount: 0, deliveryDiscount: 0 };
  if (promo.minSubtotal && subtotal < promo.minSubtotal)
    return { discount: 0, deliveryDiscount: 0 };
  let discount = 0;
  if (promo.percent) discount += (subtotal * promo.percent) / 100;
  if (promo.amount) discount += promo.amount;
  discount = Math.min(Math.round(discount), subtotal);
  const deliveryDiscount = promo.freeDelivery ? deliveryFee : 0;
  return { discount, deliveryDiscount };
}

export interface CouponQuote {
  code: string;
  label: string;
  discount: number;
  deliveryDiscount: number;
  freeDelivery: boolean;
  total: number;
}

/**
 * Server-side quote for an already applied coupon. Used by checkout to show the
 * final discount breakdown (deliveryDiscount + total) right before confirming.
 */
export async function quoteCoupon(
  code: string,
  subtotal: number,
  deliveryFee = 0,
  storeId?: string | null,
): Promise<{ ok: true; quote: CouponQuote } | { ok: false; error: string }> {
  const normalized = (code || "").trim().toUpperCase();
  if (!normalized) return { ok: false, error: "اكتب كود الخصم أولاً" };
  const res = await fetch("/api/public/coupons/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code: normalized,
      subtotal,
      deliveryFee,
      storeId: storeId || undefined,
    }),
  });
  const body = (await res.json()) as ({ ok: true } & CouponQuote) | { ok: false; error: string };
  if (!body.ok) return { ok: false, error: body.error || "كود الخصم غير صحيح" };
  const { ok: _ok, ...quote } = body;
  return { ok: true, quote };
}
