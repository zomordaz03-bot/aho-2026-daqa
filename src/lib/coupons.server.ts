// Server-side coupon catalogue + validation logic.
// Kept out of any *.functions.ts / route module scope so it is never bundled
// into the client and can hold business rules (dates, caps, minimums).

export interface CouponRule {
  code: string;
  label: string;
  percent?: number;
  amount?: number; // piasters (قرش)
  freeDelivery?: boolean;
  minSubtotal?: number; // piasters (قرش)
  maxDiscount?: number; // piasters cap for percentage coupons
  startsAt?: string; // ISO
  endsAt?: string; // ISO
  active?: boolean;
}

export const COUPONS: CouponRule[] = [
  { code: "AHO10", label: "خصم 10% على الطلب", percent: 10, maxDiscount: 5000, active: true },
  {
    code: "AHO25",
    label: "خصم 25% للطلبات فوق 200 ج.م",
    percent: 25,
    minSubtotal: 20000,
    maxDiscount: 12000,
    active: true,
  },
  { code: "WELCOME", label: "خصم 20 ج.م لأول طلب", amount: 2000, active: true },
  {
    code: "FREEDELIVERY",
    label: "توصيل مجاني",
    freeDelivery: true,
    minSubtotal: 10000,
    active: true,
  },
  {
    code: "DAKAHLIA",
    label: "خصم 15% لأهالي الدقهلية",
    percent: 15,
    minSubtotal: 12000,
    maxDiscount: 7500,
    active: true,
  },
];

export type CouponValidation =
  | {
      ok: true;
      code: string;
      label: string;
      discount: number;
      deliveryDiscount: number;
      freeDelivery: boolean;
      total: number;
    }
  | { ok: false; error: string; code?: string };

export function validateCoupon(input: {
  code: string;
  subtotal: number;
  deliveryFee?: number;
  now?: Date;
}): CouponValidation {
  const now = input.now ?? new Date();
  const deliveryFee = Math.max(0, Number(input.deliveryFee) || 0);
  const subtotal = Math.max(0, Number(input.subtotal) || 0);
  const normalized = (input.code || "").trim().toUpperCase();

  if (!normalized) return { ok: false, error: "اكتب كود الخصم أولاً" };

  const coupon = COUPONS.find((c) => c.code === normalized);
  if (!coupon || coupon.active === false)
    return { ok: false, error: "كود الخصم غير صحيح", code: normalized };

  if (coupon.startsAt && now < new Date(coupon.startsAt))
    return { ok: false, error: "كود الخصم لم يبدأ بعد", code: normalized };

  if (coupon.endsAt && now > new Date(coupon.endsAt))
    return { ok: false, error: "انتهت صلاحية كود الخصم", code: normalized };

  if (coupon.minSubtotal && subtotal < coupon.minSubtotal)
    return {
      ok: false,
      error: `الكود يتطلب حد أدنى ${(coupon.minSubtotal / 100).toFixed(2)} ج.م`,
      code: normalized,
    };

  let discount = 0;
  if (coupon.percent) discount += (subtotal * coupon.percent) / 100;
  if (coupon.amount) discount += coupon.amount;
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(Math.round(discount), subtotal);

  const deliveryDiscount = coupon.freeDelivery ? deliveryFee : 0;

  return {
    ok: true,
    code: coupon.code,
    label: coupon.label,
    discount,
    deliveryDiscount,
    freeDelivery: Boolean(coupon.freeDelivery),
    total: Math.max(0, subtotal + deliveryFee - discount - deliveryDiscount),
  };
}
