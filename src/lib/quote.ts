import { api } from "./api";
import type { CartItem } from "./cart";

/**
 * Authoritative pricing from the backend (`POST /customer/orders/quote`).
 * The server owns VAT, delivery fee, coupon discount and total — the client
 * only falls back to the local estimate when the call fails.
 * Contract: backend handover 2026-08-28. All money values are piasters.
 */
export type OrderQuote = {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tax: number;
  tip?: number;
  total: number;
  etaMinutes?: number;
  currency?: string;
  coupon?: { applied: boolean; code?: string; discount?: number };
  /** خصم اشتراك AHO Plus على رسوم التوصيل (بالقروش) لو الباك اند طبّقه. */
  plus?: { applied: boolean; plan?: string; deliveryDiscount?: number };
  warnings?: string[];
  unavailableItems?: { productId: string; name?: string }[];
};

type RawQuote = OrderQuote & { vat?: number; unavailableItems?: never[] };

export async function fetchOrderQuote(input: {
  storeId: string;
  addressId?: string;
  couponCode?: string;
  paymentMethod?: string;
  /** اشتراك AHO Plus الفعّال — الباك اند بيطبّق التوصيل المجاني في التسعير. */
  plus?: { active: boolean; plan: "single" | "family" } | null;
  /** "pickup" = استلام ذاتي من الفرع، من غير رسوم توصيل. */
  fulfillment?: "delivery" | "pickup";
  items: CartItem[];
}): Promise<OrderQuote> {
  const pickup = input.fulfillment === "pickup";
  const raw = await api<RawQuote>("/customer/orders/quote", {
    method: "POST",
    body: JSON.stringify({
      storeId: input.storeId,
      addressId: pickup ? undefined : input.addressId,
      fulfillment: input.fulfillment ?? "delivery",
      couponCode: input.couponCode,
      paymentMethod: input.paymentMethod,
      plus: input.plus?.active ? { plan: input.plus.plan } : undefined,
      items: input.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        selectedOptions: i.selectedOptions,
      })),
    }),
  });

  return {
    ...raw,
    tax: raw.tax ?? raw.vat ?? 0,
    unavailableItems: raw.unavailableItems ?? [],
    warnings: raw.warnings ?? [],
  };
}
