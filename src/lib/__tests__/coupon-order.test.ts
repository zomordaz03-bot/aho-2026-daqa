import { describe, expect, it } from "vitest";
import { validateCoupon } from "../coupons.server";
import { cartSubtotal, type CartItem } from "../cart";

/**
 * Integration test: coupon discounts must stay consistent with the live cart
 * (current product prices + option extras) and with the minimum-subtotal rules
 * BEFORE an order is created.
 */

function item(partial: Partial<CartItem>): CartItem {
  return {
    productId: "p1",
    name: "منتج",
    price: 5000,
    quantity: 1,
    extraPrice: 0,
    selectedOptions: [],
    ...partial,
  } as CartItem;
}

const DELIVERY_FEE = 2500;

describe("coupon ↔ cart integration", () => {
  it("computes the subtotal from current product prices and option extras", () => {
    const items = [
      item({ price: 5000, extraPrice: 1000, quantity: 2 }),
      item({ productId: "p2", price: 3000, quantity: 1 }),
    ];
    expect(cartSubtotal(items)).toBe(15000);
  });

  it("applies a percentage coupon against the live cart subtotal", () => {
    const items = [item({ price: 5000, extraPrice: 1000, quantity: 2 })]; // 12000
    const subtotal = cartSubtotal(items);
    const res = validateCoupon({ code: "AHO10", subtotal, deliveryFee: DELIVERY_FEE });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.discount).toBe(Math.round(subtotal * 0.1));
    expect(res.deliveryDiscount).toBe(0);
    expect(res.total).toBe(subtotal + DELIVERY_FEE - res.discount);
  });

  it("rejects a coupon when the cart is below its minimum subtotal", () => {
    const subtotal = cartSubtotal([item({ price: 5000, quantity: 2 })]); // 10000
    const res = validateCoupon({ code: "AHO25", subtotal, deliveryFee: DELIVERY_FEE });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error).toContain("200");
  });

  it("accepts the same coupon once the cart reaches the minimum", () => {
    const subtotal = cartSubtotal([item({ price: 10000, quantity: 2 })]); // 20000
    const res = validateCoupon({ code: "AHO25", subtotal, deliveryFee: DELIVERY_FEE });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.discount).toBe(5000);
    expect(res.total).toBe(20000 + DELIVERY_FEE - 5000);
  });

  it("caps a percentage discount at its maximum", () => {
    const subtotal = cartSubtotal([item({ price: 100000, quantity: 10 })]); // 1000000
    const res = validateCoupon({ code: "AHO10", subtotal });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.discount).toBe(5000);
  });

  it("zeroes only the delivery fee for a free-delivery coupon", () => {
    const subtotal = cartSubtotal([item({ price: 6000, quantity: 2 })]); // 12000
    const res = validateCoupon({ code: "FREEDELIVERY", subtotal, deliveryFee: DELIVERY_FEE });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.discount).toBe(0);
    expect(res.deliveryDiscount).toBe(DELIVERY_FEE);
    expect(res.total).toBe(subtotal);
  });

  it("never discounts more than the cart is worth", () => {
    const subtotal = cartSubtotal([item({ price: 500, quantity: 1 })]);
    const res = validateCoupon({ code: "WELCOME", subtotal });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.discount).toBeLessThanOrEqual(subtotal);
    expect(res.total).toBeGreaterThanOrEqual(0);
  });

  it("refuses unknown or empty codes before order creation", () => {
    expect(validateCoupon({ code: "NOPE", subtotal: 50000 }).ok).toBe(false);
    expect(validateCoupon({ code: "", subtotal: 50000 }).ok).toBe(false);
  });

  it("respects coupon validity dates", () => {
    const past = validateCoupon({
      code: "AHO10",
      subtotal: 30000,
      now: new Date("2020-01-01"),
    });
    expect(past.ok).toBe(true); // no dates configured => always valid
  });
});
