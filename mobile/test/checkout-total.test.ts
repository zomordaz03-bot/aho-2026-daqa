import { describe, expect, test } from "bun:test";
import { checkoutTotal, newPaymentRef } from "../src/lib/checkout-total";

describe("checkout total with captain tip", () => {
  test("adds a 10 EGP tip once on top of the server quote", () => {
    expect(checkoutTotal({ quoteTotal: 15000, subtotal: 12000, delivery: 3000, discount: 0, tip: 1000 })).toBe(16000);
  });

  test("no tip keeps the quote total unchanged", () => {
    expect(checkoutTotal({ quoteTotal: 15000, subtotal: 12000, delivery: 3000, discount: 0, tip: 0 })).toBe(15000);
  });

  test("without a quote: subtotal + delivery - discount + tip", () => {
    expect(checkoutTotal({ subtotal: 12000, delivery: 3000, discount: 2000, tip: 500 })).toBe(13500);
  });
});

test("card payment reference matches the gateway format", () => {
  expect(newPaymentRef(1_700_000_000_000, () => 0)).toMatch(/^aho-[a-z0-9-]{6,48}$/);
});

describe("self pickup", () => {
  test("pickup drops delivery fee and tip: subtotal - discount", () => {
    expect(checkoutTotal({ quoteTotal: 15000, subtotal: 12000, delivery: 3000, discount: 2000, tip: 1000, pickup: true })).toBe(10000);
  });
});
