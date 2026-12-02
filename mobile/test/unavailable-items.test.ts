import { expect, test } from "bun:test";
import { pendingUnavailable, unavailableActions, walletRefund } from "../src/lib/unavailable-items";
import { allItemsPicked, canConfirmPickup, canReportUnavailable, type CommerceOrder } from "../../shared/rider-commerce";
import type { OrderItem } from "../src/lib/types";

const item: OrderItem = { _id: "l1", productId: "p", name: "x", price: 15, quantity: 2, availability: "pending_customer" };
test("cash customer can replace or remove an unavailable item", () => {
  expect(unavailableActions({ paymentMethod: "cash" })).toEqual(["replace", "remove"]);
  expect(walletRefund({ paymentMethod: "cash" }, item)).toBeNull();
});
test("paid customer gets the item value back in the wallet, not credited until the server says so", () => {
  expect(unavailableActions({ paymentMethod: "card" })).toEqual(["remove"]);
  expect(walletRefund({ paymentMethod: "card" }, item)).toEqual({ amount: 30, credited: false });
  expect(walletRefund({ paymentMethod: "wallet" }, { ...item, availability: "removed", refund: { amount: 30, status: "credited" } })).toEqual({ amount: 30, credited: true });
});
test("only items awaiting the customer are listed", () => {
  expect(pendingUnavailable({ items: [item, { ...item, _id: "l2", availability: "available" }] })).toHaveLength(1);
});
const order: CommerceOrder = {
  id: "o", version: 1, code: "1", mode: "mart", stage: "picking", storeName: "s", customer: { name: "c", address: "a" },
  payment: "cash", paymentConfirmed: false, totalPiasters: 100, purchaseBudgetPiasters: null, approvedPurchasePiasters: null,
  courierEarningsPiasters: 0, items: [{ id: "a", name: "a", quantity: 1, totalPiasters: 50 }, { id: "b", name: "b", quantity: 1, totalPiasters: 50 }],
  checkedItemIds: ["a"], proofs: [{ id: "p", orderId: "o", stage: "pickup", verified: true }], cashCollectedPiasters: null,
};
test("rider cannot finish picking while the customer has not decided", () => {
  const pending = { ...order, items: [order.items[0], { ...order.items[1], availability: "pending_customer" as const }] };
  expect(canReportUnavailable(order, "b")).toBe(true);
  expect(canReportUnavailable(pending, "b")).toBe(false);
  expect(allItemsPicked(pending)).toBe(false);
  expect(canConfirmPickup(pending)).toBe(false);
});
test("a removed item no longer needs picking", () => {
  const removed = { ...order, items: [order.items[0], { ...order.items[1], availability: "removed" as const }] };
  expect(allItemsPicked(removed)).toBe(true);
  expect(canConfirmPickup(removed)).toBe(true);
});
