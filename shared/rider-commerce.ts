/** Proposed extension of the official order payload; all amounts are integer piasters. */
export type CommerceMode = "kiosk" | "mart";
export type CommerceStage = "offered" | "assigned" | "picking" | "picked_up" | "on_the_way" | "arrived_customer" | "delivered" | "cancelled";
export type ProofStage = "purchase" | "pickup" | "delivery";
export interface OperationsFunding {
  status: "none" | "requested" | "approved" | "transferred" | "rejected";
  transferredPiasters: number; returnedPiasters: number; transferReference?: string;
}
export interface GeoPoint { lat: number; lng: number }
/** Server-owned item availability: the rider reports, the customer decides, the backend settles money. */
export type ItemAvailability = "available" | "pending_customer" | "removed" | "replaced";
export interface CommerceItem { id: string; name: string; quantity: number; imageUrl?: string; totalPiasters: number;
  availability?: ItemAvailability; replacementName?: string }
export interface ProofReceipt {
  id: string; orderId: string; stage: ProofStage; verified: boolean;
}
export interface CommerceOrder {
  id: string; version: number; code: string; mode: CommerceMode; stage: CommerceStage;
  storeName: string; warehouse?: { name: string; address: string; location: GeoPoint };
  customer: { name: string; phone?: string; address: string; location?: GeoPoint };
  payment: "cash" | "online"; paymentConfirmed: boolean;
  totalPiasters: number; purchaseBudgetPiasters: number | null;
  approvedPurchasePiasters: number | null; courierEarningsPiasters: number | null;
  items: CommerceItem[]; checkedItemIds: string[]; proofs: ProofReceipt[];
  cashCollectedPiasters: number | null;
  operationsFunding?: OperationsFunding;
}
export interface ProofChallenge {
  id: string; orderId: string; stage: ProofStage; expiresAt: string;
}
export interface LiveCapture {
  uri: string; capturedAt: string; location: GeoPoint;
}
/** A server ledger, not a local wallet or a promise that money has been transferred. */
export interface ShiftStatement {
  id: string; version: number; label: string; currency: "EGP";
  status: "open" | "under_review" | "approved" | "settled";
  rows: Array<{ orderId: string; code: string; mode: CommerceMode; payment: "cash" | "online";
    approvedPurchasePiasters: number; collectedCashPiasters: number; courierEarningsPiasters: number;
    operationsTransferredPiasters: number; operationsReturnedPiasters: number }>;
  purchasesPiasters: number; collectedCashPiasters: number;
  ownPurchasesPiasters: number; operationsTransferredPiasters: number; operationsReturnedPiasters: number;
  productBalancePiasters: number; courierEarningsPiasters: number;
  earningsStatus: string; transferReference?: string;
}
export function isMoney(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
export function canAccept(order: CommerceOrder, hasOwnFunds: boolean) {
  return order.stage === "offered" && order.items.length > 0 &&
    (order.mode === "mart" || (remainingOwnFunds(order) !== null && (hasOwnFunds || remainingOwnFunds(order) === 0)));
}
/** Only confirmed, referenced transfers may reduce the personal cash requirement. */
export function remainingOwnFunds(order: CommerceOrder): number | null {
  if (!isMoney(order.purchaseBudgetPiasters)) return null;
  const funding = order.operationsFunding;
  if (!funding) return order.purchaseBudgetPiasters;
  if (!isMoney(funding.transferredPiasters) || !isMoney(funding.returnedPiasters) || funding.returnedPiasters > funding.transferredPiasters) return null;
  if (funding.transferredPiasters > 0 && (funding.status !== "transferred" || !funding.transferReference?.trim())) return null;
  return Math.max(0, order.purchaseBudgetPiasters - (funding.transferredPiasters - funding.returnedPiasters));
}
export function canRequestOperationsFunding(order: CommerceOrder) {
  const remaining = remainingOwnFunds(order);
  return order.mode === "kiosk" && order.stage === "offered" && remaining !== null && remaining > 0 &&
    !["requested", "approved"].includes(order.operationsFunding?.status ?? "none");
}
export function activeItems(order: CommerceOrder) {
  return order.items.filter(item => item.availability !== "removed");
}
/** An item waiting for the customer's decision blocks pickup until the server records it. */
export function awaitingCustomer(order: CommerceOrder) {
  return order.items.some(item => item.availability === "pending_customer");
}
export function canReportUnavailable(order: CommerceOrder, itemId: string) {
  const item = order.items.find(i => i.id === itemId);
  return order.stage === "picking" && Boolean(item) && (item?.availability ?? "available") === "available";
}
/** What the rider paid = the app's catalogue prices for the items actually bought (removed items excluded). */
export function catalogPurchasePiasters(order: Pick<CommerceOrder, "items">): number {
  return order.items.filter(item => item.availability !== "removed").reduce((sum, item) => sum + (isMoney(item.totalPiasters) ? item.totalPiasters : 0), 0);
}
/** Fake-GPS guard: Android reports mocked fixes; such points are never sent or used as proof. */
export function isMockedFix(position: { mocked?: boolean | null; coords?: { mocked?: boolean | null } }): boolean {
  return position.mocked === true || position.coords?.mocked === true;
}
export function allItemsPicked(order: CommerceOrder) {
  const items = activeItems(order);
  return items.length > 0 && !awaitingCustomer(order) && items.every(item => order.checkedItemIds.includes(item.id));
}
export function hasProof(order: CommerceOrder, stage: ProofStage) {
  return order.proofs.some(p => p.orderId === order.id && p.stage === stage && p.verified && Boolean(p.id));
}
export function canConfirmPickup(order: CommerceOrder) {
  if (order.stage !== "picking" || !allItemsPicked(order) || !hasProof(order, "pickup")) return false;
  // Kiosk has no receipt: the rider buys at app prices and photographs the order; the server prices it from the catalogue.
  return order.mode === "mart" || hasProof(order, "purchase");
}
export function canConfirmDelivery(order: CommerceOrder) {
  return order.stage === "arrived_customer" && hasProof(order, "delivery") &&
    (order.payment === "cash" ? order.cashCollectedPiasters === order.totalPiasters : order.paymentConfirmed);
}
export function customerTrackingVisible(order: Pick<CommerceOrder, "stage">) {
  return ["picked_up", "on_the_way", "arrived_customer"].includes(order.stage);
}
export function validateChallenge(challenge: ProofChallenge, orderId: string, stage: ProofStage, now: number) {
  return Boolean(challenge.id) && challenge.orderId === orderId && challenge.stage === stage &&
    Number.isFinite(Date.parse(challenge.expiresAt)) && Date.parse(challenge.expiresAt) > now;
}
export function validPoint(point: GeoPoint) {
  return Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
}
/** Reconcile approved purchases for BOTH payment methods. Cash purchases are recovered from COD. */
export function productBalance(rows: ShiftStatement["rows"]) {
  const ids = new Set<string>();
  let purchases = 0, collected = 0, transferred = 0, returned = 0, ownPurchases = 0;
  for (const row of rows) {
    if (!row.orderId || ids.has(row.orderId)) throw new Error("Duplicate order in statement");
    ids.add(row.orderId);
    if (!isMoney(row.approvedPurchasePiasters) || !isMoney(row.collectedCashPiasters) || !isMoney(row.courierEarningsPiasters)) throw new Error("Invalid ledger amount");
    if (!isMoney(row.operationsTransferredPiasters) || !isMoney(row.operationsReturnedPiasters) || row.operationsReturnedPiasters > row.operationsTransferredPiasters) throw new Error("Invalid operations advance");
    if (row.payment === "online" && row.collectedCashPiasters !== 0) throw new Error("Online order cannot collect COD");
    if (row.mode === "mart" && row.approvedPurchasePiasters !== 0) throw new Error("Mart has no personal purchase reimbursement");
    if (row.mode === "mart" && (row.operationsTransferredPiasters !== 0 || row.operationsReturnedPiasters !== 0)) throw new Error("Mart has no kiosk advance");
    purchases += row.approvedPurchasePiasters;
    collected += row.collectedCashPiasters;
    transferred += row.operationsTransferredPiasters;
    returned += row.operationsReturnedPiasters;
    ownPurchases += Math.max(0, row.approvedPurchasePiasters - (row.operationsTransferredPiasters - row.operationsReturnedPiasters));
    if (![purchases, collected, transferred, returned, ownPurchases].every(Number.isSafeInteger)) throw new Error("Ledger overflow");
  }
  return { purchasesPiasters: purchases, ownPurchasesPiasters: ownPurchases,
    operationsTransferredPiasters: transferred, operationsReturnedPiasters: returned,
    collectedCashPiasters: collected, productBalancePiasters: purchases - transferred + returned - collected };
}
export function statementIsConsistent(statement: ShiftStatement) {
  try {
    const expected = productBalance(statement.rows);
    const earnings = statement.rows.reduce((sum, row) => sum + row.courierEarningsPiasters, 0);
    return expected.purchasesPiasters === statement.purchasesPiasters &&
      expected.ownPurchasesPiasters === statement.ownPurchasesPiasters &&
      expected.operationsTransferredPiasters === statement.operationsTransferredPiasters &&
      expected.operationsReturnedPiasters === statement.operationsReturnedPiasters &&
      expected.collectedCashPiasters === statement.collectedCashPiasters &&
      expected.productBalancePiasters === statement.productBalancePiasters &&
      Number.isSafeInteger(earnings) && earnings === statement.courierEarningsPiasters;
  } catch { return false; }
}