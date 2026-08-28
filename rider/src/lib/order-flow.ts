import { ordersRepo } from "./repository";
import { flushQueue, startTracking, type Tracker } from "./location";
import { createLogger } from "./logger";
import type { RiderOrder, RiderOrderStatus } from "./types";

/**
 * Order lifecycle for the rider, and the single place where location tracking
 * starts and stops.
 *
 *   offered → accept()            → assigned      (tracking ON)
 *   assigned → advance("picked_up")→ picked_up
 *   picked_up → advance("on_the_way") → on_the_way (customer sees the marker)
 *   on_the_way → advance("delivered") → delivered  (tracking OFF, queue flushed)
 *
 * Every transition the backend accepts also fans out `order.updated` on the
 * customer stream, so the customer app needs no extra call.
 */

const logger = createLogger("order-flow");

export const NEXT_STATUS: Partial<Record<RiderOrderStatus, RiderOrderStatus>> = {
  assigned: "picked_up",
  picked_up: "on_the_way",
  on_the_way: "delivered",
};

export const STATUS_CTA_AR: Partial<Record<RiderOrderStatus, string>> = {
  assigned: "استلمت الطلب من المتجر",
  picked_up: "بدأت التوصيل",
  on_the_way: "تم التسليم",
};

let tracker: Tracker | null = null;
let trackedOrderId: string | null = null;

/** Idempotent: re-calling for the same order keeps the existing watcher. */
export async function startTrackingFor(orderId: string) {
  if (trackedOrderId === orderId && tracker) return true;
  stopTracking();
  tracker = await startTracking(orderId);
  trackedOrderId = tracker ? orderId : null;
  if (!tracker) logger.warn("tracking not started — permission denied");
  return Boolean(tracker);
}

export function stopTracking() {
  tracker?.stop();
  tracker = null;
  trackedOrderId = null;
}

export function trackingOrderId() {
  return trackedOrderId;
}

/** Accept a dispatch offer and immediately begin streaming the position. */
export async function acceptOffer(orderId: string): Promise<RiderOrder> {
  const order = await ordersRepo.accept(orderId);
  await startTrackingFor(orderId);
  return order;
}

/** Moves the order one step forward and manages the tracking lifecycle. */
export async function advance(order: Pick<RiderOrder, "_id" | "status">): Promise<RiderOrder> {
  const next = NEXT_STATUS[order.status];
  if (!next) throw new Error(`لا يوجد انتقال متاح من الحالة ${order.status}`);

  const updated = await ordersRepo.updateStatus(
    order._id,
    next as "picked_up" | "on_the_way" | "delivered",
  );

  if (next === "on_the_way") await startTrackingFor(order._id);
  if (next === "delivered") {
    stopTracking();
    await flushQueue();
  }
  logger.debug("status advanced", { orderId: order._id, from: order.status, to: next });
  return updated ?? ({ ...order, status: next } as RiderOrder);
}

/** Rehydrate after a cold start: resume tracking for whatever is in flight. */
export async function resumeActiveTracking() {
  try {
    const active = await ordersRepo.active();
    const live = active.find((o) => o.status === "assigned" || o.status === "picked_up" || o.status === "on_the_way");
    if (live) await startTrackingFor(live._id);
    else stopTracking();
    return live ?? null;
  } catch (error) {
    logger.warn("resume tracking failed", error);
    return null;
  }
}
