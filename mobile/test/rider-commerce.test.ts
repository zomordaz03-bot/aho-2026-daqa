import { expect, test } from "bun:test";
import { allItemsPicked, canAccept, canConfirmDelivery, canConfirmPickup, customerTrackingVisible, productBalance, statementIsConsistent, type CommerceOrder, type ShiftStatement } from "../../shared/rider-commerce";
import { parsePiasters } from "../../rider/src/lib/money-input";
import { captureAndUploadProof } from "../../rider/src/lib/proof-flow";
import type { CommerceAdapter, RiderDeviceAdapter } from "../../rider/src/lib/commerce-adapter";

const order: CommerceOrder = {
  id: "order-1", version: 1, code: "1", mode: "kiosk", stage: "offered", storeName: "AHO كشك",
  customer: { name: "customer", address: "address" }, payment: "online", paymentConfirmed: true,
  totalPiasters: 13500, purchaseBudgetPiasters: 10000, approvedPurchasePiasters: null, courierEarningsPiasters: 2000,
  items: [{ id: "product-1", name: "product", quantity: 2, totalPiasters: 10000 }], checkedItemIds: [], proofs: [], cashCollectedPiasters: null,
};
const row = { orderId: "1", code: "1", mode: "kiosk" as const, payment: "online" as const,
  operationsTransferredPiasters: 0, operationsReturnedPiasters: 0,
  approvedPurchasePiasters: 10000, collectedCashPiasters: 0, courierEarningsPiasters: 2000 };
test("kiosk offer requires confirmation of personal funds, even when customer paid online", () => {
  expect(canAccept(order, false)).toBe(false);
  expect(canAccept(order, true)).toBe(true);
  expect(canAccept({ ...order, purchaseBudgetPiasters: null }, true)).toBe(false);
});
test("mart picking does not require a personal purchase budget", () => {
  expect(canAccept({ ...order, mode: "mart", purchaseBudgetPiasters: null }, false)).toBe(true);
});
test("online reimbursement returns only product cost, not courier earnings", () => {
  expect(productBalance([row]).productBalancePiasters).toBe(10000);
  expect(productBalance([{ ...row, courierEarningsPiasters: 9000 }]).productBalancePiasters).toBe(10000);
});
test("cash purchases are recovered from COD and are not paid to the rider a second time", () => {
  expect(productBalance([{ ...row, payment: "cash", collectedCashPiasters: 13500 }]).productBalancePiasters).toBe(-3500);
});
test("mixed shift offsets purchases and cash without subtracting delivery earnings", () => {
  expect(productBalance([row, { ...row, orderId: "2", payment: "cash", collectedCashPiasters: 13500 }])).toEqual({
    purchasesPiasters: 20000, collectedCashPiasters: 13500, productBalancePiasters: 6500,
    ownPurchasesPiasters: 20000, operationsTransferredPiasters: 0, operationsReturnedPiasters: 0,
  });
});
test("mart has no personal product reimbursement", () => {
  expect(() => productBalance([{ ...row, mode: "mart" }])).toThrow();
  expect(productBalance([{ ...row, mode: "mart", approvedPurchasePiasters: 0, payment: "cash", collectedCashPiasters: 13500 }]).productBalancePiasters).toBe(-13500);
});
test("ledger rejects duplicates, invented online cash and negative costs", () => {
  expect(() => productBalance([row, row])).toThrow();
  expect(() => productBalance([{ ...row, collectedCashPiasters: 1 }])).toThrow();
  expect(() => productBalance([{ ...row, approvedPurchasePiasters: -1 }])).toThrow();
});
test("statement totals must match the official rows before settlement is available", () => {
  const statement: ShiftStatement = { id: "shift-1", version: 1, label: "shift", currency: "EGP", status: "approved", rows: [row],
    ownPurchasesPiasters: 10000, operationsTransferredPiasters: 0, operationsReturnedPiasters: 0,
    purchasesPiasters: 10000, collectedCashPiasters: 0, productBalancePiasters: 10000, courierEarningsPiasters: 2000, earningsStatus: "separate" };
  expect(statementIsConsistent(statement)).toBe(true);
  expect(statementIsConsistent({ ...statement, productBalancePiasters: 12000 })).toBe(false);
});
test("rider must prepare every warehouse item, not just one", () => {
  const mart = { ...order, mode: "mart" as const, items: [...order.items, { id: "product-2", name: "second", quantity: 1, totalPiasters: 2000 }], checkedItemIds: ["product-1"] };
  expect(allItemsPicked(mart)).toBe(false);
  expect(allItemsPicked({ ...mart, checkedItemIds: ["product-1", "product-2"] })).toBe(true);
});
test("kiosk pickup needs both verified photos; no receipt or typed price is required", () => {
  const picked = { ...order, stage: "picking" as const, checkedItemIds: ["product-1"], approvedPurchasePiasters: 10000,
    proofs: [{ id: "p1", orderId: order.id, stage: "purchase" as const, verified: true }, { id: "p2", orderId: order.id, stage: "pickup" as const, verified: true }] };
  expect(canConfirmPickup(picked)).toBe(true);
  expect(canConfirmPickup({ ...picked, approvedPurchasePiasters: null })).toBe(true);
  expect(canConfirmPickup({ ...picked, proofs: picked.proofs.slice(0, 1) })).toBe(false);
});
test("customer tracking starts after pickup, not while the rider shops", () => {
  expect(customerTrackingVisible({ stage: "assigned" })).toBe(false);
  expect(customerTrackingVisible({ stage: "picking" })).toBe(false);
  expect(customerTrackingVisible({ stage: "picked_up" })).toBe(true);
  expect(customerTrackingVisible({ stage: "on_the_way" })).toBe(true);
});
test("delivery requires a saved live proof and server-confirmed online payment", () => {
  const delivered = { ...order, stage: "arrived_customer" as const,
    proofs: [{ id: "p", orderId: order.id, stage: "delivery" as const, verified: true }] };
  expect(canConfirmDelivery(delivered)).toBe(true);
  expect(canConfirmDelivery({ ...delivered, paymentConfirmed: false })).toBe(false);
  expect(canConfirmDelivery({ ...delivered, proofs: [] })).toBe(false);
});
test("cash delivery requires exact cash collection recorded by the server", () => {
  const cash = { ...order, stage: "arrived_customer" as const, payment: "cash" as const,
    proofs: [{ id: "p", orderId: order.id, stage: "delivery" as const, verified: true }] };
  expect(canConfirmDelivery({ ...cash, cashCollectedPiasters: 13500 })).toBe(true);
  expect(canConfirmDelivery({ ...cash, cashCollectedPiasters: 13499 })).toBe(false);
});
test("money entry supports Arabic digits and keeps exact piasters", () => {
  expect(parsePiasters("١٠٠٫٢٥")).toBe(10025);
  expect(parsePiasters("100.25")).toBe(10025);
  expect(parsePiasters("100.256")).toBe(null);
  expect(parsePiasters("-100")).toBe(null);
});

function proofFixture(verified: boolean) {
  let deleted = "", uploads = 0;
  const challenge = { id: "challenge", orderId: order.id, stage: "delivery" as const, expiresAt: "2026-12-02T10:00:00Z" };
  const api = { proofChallenge: async () => challenge, uploadProof: async () => { uploads++; return { id: "proof", orderId: order.id, stage: "delivery" as const, verified }; } } as unknown as CommerceAdapter;
  const device = { captureLive: async () => ({ uri: "file://temporary-camera.jpg", capturedAt: "2026-12-02T09:00:00Z", location: { lat: 31, lng: 31 } }),
    discardCapture: async (uri: string) => { deleted = uri; } } as unknown as RiderDeviceAdapter;
  return { api, device, deleted: () => deleted, uploads: () => uploads };
}
test("live camera flow only reports server-verified evidence and deletes the temporary file", async () => {
  const f = proofFixture(true);
  expect((await captureAndUploadProof(f.api, f.device, order.id, "delivery", () => Date.parse("2026-12-02T09:00:00Z")))?.verified).toBe(true);
  expect(f.deleted()).toBe("file://temporary-camera.jpg");
});
test("unverified upload never unlocks delivery and its local photo is deleted", async () => {
  const f = proofFixture(false);
  await expect(captureAndUploadProof(f.api, f.device, order.id, "delivery", () => Date.parse("2026-12-02T09:00:00Z"))).rejects.toThrow();
  expect(f.deleted()).toBe("file://temporary-camera.jpg");
});
test("expired challenge does not allow a camera upload", async () => {
  const f = proofFixture(true);
  await expect(captureAndUploadProof(f.api, f.device, order.id, "delivery", () => Date.parse("2026-12-02T10:00:00Z"))).rejects.toThrow();
  expect(f.uploads()).toBe(0);
});
import { catalogPurchasePiasters, isMockedFix } from "../../shared/rider-commerce";
test("rider purchase equals app prices of bought items, excluding removed ones", () => {
  expect(catalogPurchasePiasters({ items: [{ id: "a", name: "a", quantity: 1, totalPiasters: 1500 }, { id: "b", name: "b", quantity: 2, totalPiasters: 3000, availability: "removed" }] })).toBe(1500);
});
test("fake GPS fixes are detected", () => {
  expect(isMockedFix({ mocked: true })).toBe(true);
  expect(isMockedFix({ coords: { mocked: true } })).toBe(true);
  expect(isMockedFix({ mocked: false })).toBe(false);
});
