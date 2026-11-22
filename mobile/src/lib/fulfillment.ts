/** "استلم بنفسك" helpers — identical rules to the website. */
export type Fulfillment = "delivery" | "pickup";

/** Every delivery needs its address selector, including prescription-only orders. */
export function needsDeliveryAddress(isPickup: boolean): boolean {
  return !isPickup;
}

/** Pickup is ready in about half the delivery time, never under 10 minutes. */
export function pickupReadyMinutes(etaMinutes?: number): number {
  return Math.max(10, Math.round((etaMinutes ?? 30) * 0.5));
}

/** 4-digit pickup code derived from the order id — the customer tells it to the cashier. */
export function pickupCode(orderId: string): string {
  let hash = 0;
  for (const ch of orderId) hash = (hash * 31 + ch.charCodeAt(0)) % 10000;
  return String(hash).padStart(4, "0");
}

/** Server-issued pickup code when present, otherwise the shared derived one. */
export function orderPickupCode(order: { _id: string; pickupCode?: string | null; pickup?: unknown }): string {
  const fromPickup =
    order.pickup && typeof order.pickup === "object" ? (order.pickup as { code?: string }).code : undefined;
  return order.pickupCode || fromPickup || pickupCode(order._id);
}
