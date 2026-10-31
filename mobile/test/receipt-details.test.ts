import { expect, test } from "bun:test";
import { receiptDetails } from "../src/lib/receipt-details";
import type { Order } from "../src/lib/types";

/**
 * The customer asked that every order carries: captain name, delivery date,
 * tax, app commission and the new-customer discount. The app renders each of
 * these only when the backend sends it — this test locks the exact field
 * names the backend must return (see the backend handover MD).
 */
const base: Order = {
  _id: "68f1ab2c3d4e5f60718293a4",
  createdAt: "2026-10-31T10:00:00.000Z",
  deliveredAt: "2026-10-31T10:42:00.000Z",
  paymentMethod: "cash",
  subtotal: 10000,
  deliveryFee: 2000,
  discount: 500,
  items: [{ productId: "p1", name: "مياه", price: 5000, quantity: 2 }],
  rider: { name: "كابتن محمد" },
} as unknown as Order;

test("receipt shows captain name and delivery date when the server sends them", () => {
  const r = receiptDetails(base);
  expect(r.riderName).toBe("كابتن محمد");
  expect(r.delivered).not.toBeNull();
  // ar-EG formats with Arabic-Indic digits, so the year renders as ٢٠٢٦.
  expect(r.delivered!.date).toMatch(/٢٠٢٦|2026/);
  expect(r.delivered!.time.length).toBeGreaterThan(0);
  expect(r.delivered!.day.length).toBeGreaterThan(0);
});

test("receipt itemizes tax, app commission and new-customer discount", () => {
  const r = receiptDetails({
    ...base,
    tax: 280,
    taxPercent: 14,
    serviceFee: 300,
    newCustomerDiscount: 500,
    welcomeDiscountPercent: 5,
  } as unknown as Order);

  const tax = r.fees.find((f) => f.label.includes("ضريبة"));
  expect(tax?.amount).toBe(280);
  expect(tax?.label).toContain("14%");

  const fee = r.fees.find((f) => f.label.includes("عمولة التطبيق"));
  expect(fee?.amount).toBe(300);

  const welcome = r.discounts.find((d) => d.label.includes("عميل جديد"));
  expect(welcome?.amount).toBe(500);
  expect(welcome?.label).toContain("5%");
  expect(welcome?.negative).toBe(true);
});

test("receipt never invents fields the server did not send", () => {
  const bare = receiptDetails({ ...base, rider: undefined, deliveredAt: undefined } as unknown as Order);
  expect(bare.riderName).toBeUndefined();
  expect(bare.delivered).toBeNull();
  expect(bare.fees.some((f) => f.label.includes("ضريبة"))).toBe(false);
  expect(bare.fees.some((f) => f.label.includes("عمولة"))).toBe(false);
  expect(bare.discounts.some((d) => d.label.includes("عميل جديد"))).toBe(false);
});

test("accepted backend aliases all map to the same lines", () => {
  for (const key of ["serviceFee", "appFee", "platformFee"] as const) {
    const r = receiptDetails({ ...base, [key]: 150 } as unknown as Order);
    expect(r.fees.find((f) => f.label.includes("عمولة التطبيق"))?.amount).toBe(150);
  }
  for (const key of ["newCustomerDiscount", "firstOrderDiscount"] as const) {
    const r = receiptDetails({ ...base, [key]: 250 } as unknown as Order);
    expect(r.discounts.find((d) => d.label.includes("عميل جديد"))?.amount).toBe(250);
  }
  for (const key of ["tax", "vat"] as const) {
    const r = receiptDetails({ ...base, [key]: 140 } as unknown as Order);
    expect(r.fees.find((f) => f.label.includes("ضريبة"))?.amount).toBe(140);
  }
});

import { receiptDetails as rd2 } from "../src/lib/receipt-details";
import { test as t2, expect as e2 } from "vitest";
t2("backend sample: welcome 5% is part of discount, never deducted twice", () => {
  const r = rd2({ _id: "x", items: [{ price: 10000, quantity: 1 }], subtotal: 10000, deliveryFee: 2000, discount: 500, total: 11780, tax: 280, taxPercent: 14, serviceFee: 0, newCustomerDiscount: 500, welcomeDiscountPercent: 5 } as any);
  e2(r.saved).toBe(500);
  e2(r.discounts.reduce((s, d) => s + d.amount, 0)).toBe(500);
  e2(r.fees.find((f) => f.label.includes("14%"))?.amount).toBe(280);
});
