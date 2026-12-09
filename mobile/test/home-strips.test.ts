import { expect, test } from "bun:test";
import { activeOrders, latestDelivered, liveOrderLabel, openBasketSummary, planReorder } from "../src/lib/home-strips";
import type { Order, Product } from "../src/lib/types";

const order = (o: Partial<Order>): Order => ({ _id: "o", storeId: "s1", items: [], subtotal: 0, deliveryFee: 0, total: 0, status: "delivered", createdAt: "2026-12-01T10:00:00Z", ...o });
const product = (p: Partial<Product>): Product => ({ _id: "p1", name: "برجر", price: 5000, category: "c", isAvailable: true, ...p });

test("reorder card uses the newest delivered order only", () => {
  const list = [
    order({ _id: "a", createdAt: "2026-12-01T10:00:00Z", items: [{ productId: "p1", name: "x", price: 1, quantity: 1 }] }),
    order({ _id: "b", createdAt: "2026-12-05T10:00:00Z", items: [{ productId: "p1", name: "x", price: 1, quantity: 1 }] }),
    order({ _id: "c", status: "cancelled", createdAt: "2026-12-08T10:00:00Z", items: [{ productId: "p1", name: "x", price: 1, quantity: 1 }] }),
  ];
  expect(latestDelivered(list)?._id).toBe("b");
  expect(latestDelivered([])).toBeNull();
});

test("reorder takes current catalogue prices and reports unavailable or changed items", () => {
  const plan = planReorder(
    order({ items: [
      { productId: "p1", name: "برجر", price: 5000, quantity: 2, selectedOptions: ["الحجم: كبير"] },
      { productId: "p2", name: "عصير", price: 1000, quantity: 1 },
      { productId: "p3", name: "بطاطس", price: 1500, quantity: 1 },
    ] }),
    [
      product({ _id: "p1", price: 5000, options: [{ title: "الحجم", choices: [{ label: "كبير", extraPrice: 1000 }] }] }),
      product({ _id: "p2", isAvailable: false }),
      product({ _id: "p3", price: 1500 }),
    ],
  );
  expect(plan.unavailable).toEqual(["عصير"]);
  expect(plan.add.map((l) => [l.product._id, l.unit, l.quantity])).toEqual([["p1", 6000, 2], ["p3", 1500, 1]]);
  expect(plan.changed.map((l) => l.product._id)).toEqual(["p1"]);
});

test("a removed option choice blocks the item", () => {
  const plan = planReorder(order({ items: [{ productId: "p1", name: "برجر", price: 5000, quantity: 1, selectedOptions: ["الحجم: وسط"] }] }),
    [product({ options: [{ title: "الحجم", choices: [{ label: "كبير", extraPrice: 0 }] }] })]);
  expect(plan.add).toEqual([]);
  expect(plan.unavailable).toEqual(["برجر"]);
});

test("live strip shows newest unfinished order and pickup never mentions the courier", () => {
  const list = [order({ _id: "x", status: "preparing", createdAt: "2026-12-01T10:00:00Z" }), order({ _id: "y", status: "on_the_way", createdAt: "2026-12-02T10:00:00Z" }), order({ _id: "z" })];
  expect(activeOrders(list).map((o) => o._id)).toEqual(["y", "x"]);
  expect(liveOrderLabel({ status: "on_the_way", etaMinutes: 12 })).toMatchObject({ text: "الطلب في الطريق", eta: 12 });
  expect(liveOrderLabel({ status: "ready", fulfillment: "pickup" }).text).not.toContain("الكابتن");
});

test("open basket strip shows the newest basket and counts the others", () => {
  const s = openBasketSummary([{ storeName: "أ", lines: [{ quantity: 1 }] }, { storeName: "مطعم البيت", lines: [{ quantity: 2 }, { quantity: 1 }] }]);
  expect(s).toMatchObject({ count: 3, others: 1 });
  expect(s?.basket.storeName).toBe("مطعم البيت");
  expect(openBasketSummary([])).toBeNull();
});
