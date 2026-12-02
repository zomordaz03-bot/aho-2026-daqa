import { api } from "./api";
import { ordersRepo } from "./repository";
import type { Address, Order } from "./types";
import type { CartLine } from "./cart";

/**
 * Quick order (طلب سريع): the customer picks products and sends the order in
 * one tap, skipping the manual checkout screens. Everything else stays
 * server-authoritative — the quote decides the final total and the same
 * /customer/orders endpoint creates the order, so pricing and dispatch rules
 * are identical to the normal flow.
 *
 * Deliberately fixed choices (that is what makes it "quick"):
 * - delivery to the customer's selected/default address
 * - cash on delivery (no gateway round-trip, no wallet check)
 * - no tip, no coupon, no notes
 */

export type QuickOrderInput = {
  storeId: string;
  address: Address;
  lines: CartLine[];
  /** Same key for retries of the same basket so the server rejects duplicates. */
  idempotencyKey?: string;
};

export function quickItems(lines: CartLine[]) {
  return lines.map((l) => ({ productId: l.productId, quantity: l.quantity, selectedOptions: l.options ?? [] }));
}

/** Server quote for the quick order — the only total the customer sees. */
export function quickQuote(input: QuickOrderInput) {
  return ordersRepo.quote({
    storeId: input.storeId,
    addressId: input.address._id,
    fulfillment: "delivery",
    paymentMethod: "cash",
    items: quickItems(input.lines),
  });
}

/** Places the order immediately. Returns the created order. */
export function placeQuickOrder(input: QuickOrderInput) {
  return api<Order>("/customer/orders", {
    method: "POST",
    body: JSON.stringify({
      storeId: input.storeId,
      items: quickItems(input.lines),
      addressId: input.address._id,
      fulfillment: "delivery",
      paymentMethod: "cash",
      idempotencyKey: input.idempotencyKey,
    }),
    ...(input.idempotencyKey ? { headers: { "Idempotency-Key": input.idempotencyKey } } : {}),
  });
}

/** Human-readable reason a quick order cannot be sent yet, or null when ready. */
export function quickOrderBlocker(opts: {
  linesCount: number;
  address: Address | null;
  addressesLoaded: boolean;
  hasPrescription: boolean;
}): string | null {
  if (opts.linesCount === 0 && !opts.hasPrescription) return "السلة فاضية — ضيف منتجات الأول";
  if (opts.hasPrescription) return "طلبات الروشتة لازم تتبعت من شاشة تنفيذ الطلب العادية";
  if (!opts.addressesLoaded) return null; // still loading; the button shows a spinner
  if (!opts.address) return "مفيش عنوان توصيل محفوظ — ضيف عنوان الأول";
  return null;
}
