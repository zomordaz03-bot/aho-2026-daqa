import type { CommerceOrder, GeoPoint, LiveCapture, ProofChallenge, ProofReceipt, ProofStage, ShiftStatement } from "../../../shared/rider-commerce";

export interface OrderMutation { orderId: string; version: number; idempotencyKey: string }
/** Inject the official backend adapter. No guessed endpoints, local payments or status fallbacks. */
export interface CommerceAdapter {
  accept(input: OrderMutation & { ownFundsConfirmed: boolean }): Promise<CommerceOrder>;
  reject(input: OrderMutation & { reason: "no_personal_funds" | "unavailable" }): Promise<CommerceOrder>;
  requestOperationsFunding(input: OrderMutation & { amountPiasters: number }): Promise<CommerceOrder>;
  /** Opens the configured operations contact; never confirms or fabricates a transfer. */
  contactOperations(input: { orderId: string; code: string; amountPiasters: number | null }): Promise<void>;
  startPicking(input: OrderMutation): Promise<CommerceOrder>;
  setPickedItems(input: OrderMutation & { itemIds: string[] }): Promise<CommerceOrder>;
  /** Flags an item for the customer to replace/remove (cash) or have refunded to the AHO Pay wallet (paid). */
  reportUnavailable(input: OrderMutation & { itemId: string }): Promise<CommerceOrder>;
  requestPurchaseApproval(input: OrderMutation & { amountPiasters: number; proofId: string }): Promise<CommerceOrder>;
  confirmPickup(input: OrderMutation & { location: GeoPoint }): Promise<CommerceOrder>;
  startDelivery(input: OrderMutation): Promise<CommerceOrder>;
  arriveCustomer(input: OrderMutation & { location: GeoPoint }): Promise<CommerceOrder>;
  confirmCash(input: OrderMutation & { amountPiasters: number }): Promise<CommerceOrder>;
  confirmDelivery(input: OrderMutation): Promise<CommerceOrder>;
  proofChallenge(input: { orderId: string; stage: ProofStage }): Promise<ProofChallenge>;
  uploadProof(input: { challenge: ProofChallenge; capture: LiveCapture; idempotencyKey: string }): Promise<ProofReceipt>;
  getOrder(orderId: string): Promise<CommerceOrder>;
  getStatement(statementId: string): Promise<ShiftStatement>;
  requestSettlement(input: { statementId: string; version: number; idempotencyKey: string }): Promise<ShiftStatement>;
}
/** Every retry of the same action and order version uses the same key. */
export function mutation(order: CommerceOrder, action: string): OrderMutation {
  return { orderId: order.id, version: order.version, idempotencyKey: `commerce:${order.id}:${order.version}:${action}` };
}
export interface RiderDeviceAdapter {
  captureLive(): Promise<LiveCapture | null>;
  discardCapture(uri: string): Promise<void>;
  getLocation(): Promise<GeoPoint>;
  navigateTo(point: GeoPoint): Promise<void>;
  callCustomer(phone: string): Promise<void>;
}