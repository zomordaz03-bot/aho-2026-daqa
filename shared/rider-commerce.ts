/** Proposed extension of the official order payload; all amounts are integer piasters. */
export type CommerceMode = "kiosk" | "mart";
export type CommerceStage = "offered" | "assigned" | "picking" | "picked_up" | "on_the_way" | "arrived_customer" | "delivered" | "cancelled";
export type ProofStage = "purchase" | "pickup" | "delivery";
export interface GeoPoint { lat: number; lng: number }
export interface CommerceItem { id: string; name: string; quantity: number; imageUrl?: string; totalPiasters: number }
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
    approvedPurchasePiasters: number; collectedCashPiasters: number; courierEarningsPiasters: number }>;
  purchasesPiasters: number; collectedCashPiasters: number;
  productBalancePiasters: number; courierEarningsPiasters: number;
  earningsStatus: string; transferReference?: string;
}
export function isMoney(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
export function canAccept(order: CommerceOrder, hasOwnFunds: boolean) {
  return order.stage === "offered" && order.items.length > 0 &&
    (order.mode === "mart" || (isMoney(order.purchaseBudgetPiasters) && hasOwnFunds));
}
export function allItemsPicked(order: CommerceOrder) {
  return order.items.length > 0 && order.items.every(item => order.checkedItemIds.includes(item.id));
}
export function hasProof(order: CommerceOrder, stage: ProofStage) {
  return order.proofs.some(p => p.orderId === order.id && p.stage === stage && p.verified && Boolean(p.id));
}
export function canConfirmPickup(order: CommerceOrder) {
  if (order.stage !== "picking" || !allItemsPicked(order) || !hasProof(order, "pickup")) return false;
  return order.mode === "mart" || (isMoney(order.approvedPurchasePiasters) && hasProof(order, "purchase"));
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
  let purchases = 0, collected = 0;
  for (const row of rows) {
    if (!row.orderId || ids.has(row.orderId)) throw new Error("Duplicate order in statement");
    ids.add(row.orderId);
    if (!isMoney(row.approvedPurchasePiasters) || !isMoney(row.collectedCashPiasters) || !isMoney(row.courierEarningsPiasters)) throw new Error("Invalid ledger amount");
    if (row.payment === "online" && row.collectedCashPiasters !== 0) throw new Error("Online order cannot collect COD");
    if (row.mode === "mart" && row.approvedPurchasePiasters !== 0) throw new Error("Mart has no personal purchase reimbursement");
    purchases += row.approvedPurchasePiasters;
    collected += row.collectedCashPiasters;
    if (!Number.isSafeInteger(purchases) || !Number.isSafeInteger(collected)) throw new Error("Ledger overflow");
  }
  return { purchasesPiasters: purchases, collectedCashPiasters: collected, productBalancePiasters: purchases - collected };
}
export function statementIsConsistent(statement: ShiftStatement) {
  try {
    const expected = productBalance(statement.rows);
    const earnings = statement.rows.reduce((sum, row) => sum + row.courierEarningsPiasters, 0);
    return expected.purchasesPiasters === statement.purchasesPiasters &&
      expected.collectedCashPiasters === statement.collectedCashPiasters &&
      expected.productBalancePiasters === statement.productBalancePiasters &&
      Number.isSafeInteger(earnings) && earnings === statement.courierEarningsPiasters;
  } catch { return false; }
}