import { expect, test } from "bun:test";
import { canAccept, canRequestOperationsFunding, remainingOwnFunds, productBalance, statementIsConsistent, type CommerceOrder } from "../../shared/rider-commerce";

const order: CommerceOrder = {
  id: "k1", version: 1, code: "K1", mode: "kiosk", stage: "offered", storeName: "kiosk",
  customer: { name: "customer", address: "address" }, payment: "online", paymentConfirmed: true,
  totalPiasters: 13500, purchaseBudgetPiasters: 10000, approvedPurchasePiasters: null,
  courierEarningsPiasters: 2000, cashCollectedPiasters: null,
  items: [{ id: "i1", name: "item", quantity: 1, totalPiasters: 10000 }], checkedItemIds: [], proofs: [],
};
const funding = { status: "transferred" as const, transferredPiasters: 10000, returnedPiasters: 0, transferReference: "verified-reference" };
const row = { orderId: "k1", code: "K1", mode: "kiosk" as const, payment: "online" as const,
  approvedPurchasePiasters: 10000, collectedCashPiasters: 0, courierEarningsPiasters: 2000,
  operationsTransferredPiasters: 10000, operationsReturnedPiasters: 0 };

test("no personal liquidity can request operations funding instead of accepting", () => {
  expect(canAccept(order, false)).toBe(false);
  expect(canRequestOperationsFunding(order)).toBe(true);
});
test("request or approval without actual transfer cannot fund acceptance", () => {
  for (const status of ["requested", "approved"] as const) {
    const pending = { ...order, operationsFunding: { status, transferredPiasters: 0, returnedPiasters: 0 } };
    expect(canAccept(pending, false)).toBe(false);
    expect(canRequestOperationsFunding(pending)).toBe(false);
  }
});
test("confirmed 100 EGP transfer covers a 100 EGP budget without personal funds", () => {
  expect(remainingOwnFunds({ ...order, operationsFunding: funding })).toBe(0);
  expect(canAccept({ ...order, operationsFunding: funding }, false)).toBe(true);
  expect(canRequestOperationsFunding({ ...order, operationsFunding: funding })).toBe(false);
});
test("a transfer without a verified reference is not usable", () => {
  expect(canAccept({ ...order, operationsFunding: { ...funding, transferReference: "" } }, true)).toBe(false);
});
test("partial 60 EGP funding requires personal confirmation of the remaining 40 EGP", () => {
  const partial = { ...order, operationsFunding: { ...funding, transferredPiasters: 6000 } };
  expect(remainingOwnFunds(partial)).toBe(4000);
  expect(canAccept(partial, false)).toBe(false);
  expect(canAccept(partial, true)).toBe(true);
});
test("returned funding no longer covers purchase cash", () => {
  expect(remainingOwnFunds({ ...order, operationsFunding: { ...funding, returnedPiasters: 4000 } })).toBe(4000);
});
test("mart and already assigned requests cannot ask for kiosk financing", () => {
  expect(canRequestOperationsFunding({ ...order, mode: "mart" })).toBe(false);
  expect(canRequestOperationsFunding({ ...order, stage: "assigned" })).toBe(false);
});
test("operations-funded online products are not reimbursed twice", () => {
  const totals = productBalance([row]);
  expect(totals.productBalancePiasters).toBe(0);
  expect(totals.ownPurchasesPiasters).toBe(0);
  expect(totals.operationsTransferredPiasters).toBe(10000);
});
test("operations-funded cash order remits the full 135 EGP cash collection", () => {
  expect(productBalance([{ ...row, payment: "cash", collectedCashPiasters: 13500 }]).productBalancePiasters).toBe(-13500);
});
test("mixed funding reimburses only the 40 EGP personal contribution", () => {
  const totals = productBalance([{ ...row, operationsTransferredPiasters: 6000 }]);
  expect(totals.ownPurchasesPiasters).toBe(4000);
  expect(totals.productBalancePiasters).toBe(4000);
});
test("unused 20 EGP remains owed until the return is confirmed", () => {
  expect(productBalance([{ ...row, operationsTransferredPiasters: 12000 }]).productBalancePiasters).toBe(-2000);
  expect(productBalance([{ ...row, operationsTransferredPiasters: 12000, operationsReturnedPiasters: 2000 }]).productBalancePiasters).toBe(0);
});
test("cancelled unspent advance must still be accounted for", () => {
  expect(productBalance([{ ...row, approvedPurchasePiasters: 0 }]).productBalancePiasters).toBe(-10000);
});
test("invalid returns and mart funding fail closed", () => {
  expect(() => productBalance([{ ...row, operationsReturnedPiasters: 10001 }])).toThrow();
  expect(() => productBalance([{ ...row, mode: "mart", approvedPurchasePiasters: 0 }])).toThrow();
});
test("shift statement cannot conceal advances or pretend a double refund", () => {
  const statement = { id: "s1", version: 1, label: "shift", currency: "EGP" as const, status: "approved" as const,
    rows: [row], ...productBalance([row]), courierEarningsPiasters: 2000, earningsStatus: "separate" };
  expect(statementIsConsistent(statement)).toBe(true);
  expect(statementIsConsistent({ ...statement, operationsTransferredPiasters: 0 })).toBe(false);
  expect(statementIsConsistent({ ...statement, productBalancePiasters: 10000 })).toBe(false);
});