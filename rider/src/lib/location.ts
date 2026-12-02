import { isMockedFix } from "../../../shared/rider-commerce";
import { SEND_MIN_INTERVAL_MS, shouldSendLocation } from "./location-throttle";
import * as Location from "expo-location";
import { locationRepo } from "./repository";
import { getJSON, KEYS, remove, setJSON } from "./storage";
import { createLogger } from "./logger";
import { getPermissionState, requestBackground } from "./permissions";
import type { LatLng } from "./types";

/**
 * Location pipeline for an active delivery.
 *
 * - foreground + background permission handling
 * - throttled pings (distance + time based) so we don't burn battery/quota
 * - offline queue in MMKV, flushed as a batch when the network returns
 */

const logger = createLogger("location");

const QUEUE_LIMIT = 200;

type QueuedPoint = LatLng & { orderId?: string; at: string };

function queue(): QueuedPoint[] {
  return getJSON<QueuedPoint[]>(KEYS.queue) ?? [];
}

function enqueue(point: QueuedPoint) {
  const next = [...queue(), point].slice(-QUEUE_LIMIT);
  setJSON(KEYS.queue, next);
}

export async function flushQueue() {
  const points = queue();
  if (!points.length) return;
  try {
    await locationRepo.batch(points);
    remove(KEYS.queue);
    logger.debug("flushed location queue", { count: points.length });
  } catch {
    /* stay queued until the next flush */
  }
}

function distanceMeters(a: LatLng, b: LatLng) {
  const R = 6371e3;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Foreground grant is mandatory; background is best-effort (the courier can
 * still work with the app open). Returns false only when we cannot track at all.
 */
export async function ensurePermissions(background: boolean) {
  const state = background ? await requestBackground() : await getPermissionState();
  if (state.level === "none") return false;
  if (background && state.level !== "background") {
    logger.warn("background denied — tracking while foregrounded only");
  }
  return true;
}

export type Tracker = { stop: () => void };

/**
 * Starts streaming the courier position for one order.
 * Call `stop()` on delivery/cancel — leaving it running drains the battery.
 */
export async function startTracking(orderId: string): Promise<Tracker | null> {
  if (!(await ensurePermissions(true))) {
    logger.warn("location permission denied");
    return null;
  }

  let last: { point: LatLng; at: number } | null = null;
  let mockReported = false;

  const subscription = await Location.watchPositionAsync(
    {
      // Balanced ≈100m radius on Android fuses WiFi/cell and is markedly
      // cheaper than High GPS while staying accurate enough for a scooter.
      accuracy: Location.Accuracy.Balanced,
      timeInterval: SEND_MIN_INTERVAL_MS,
      distanceInterval: 0,
    },
    (position) => {
      // Never forward a fake-GPS fix; tell the server once so operations can review the rider.
      if (isMockedFix(position)) {
        if (!mockReported) { mockReported = true; void locationRepo.reportMock({ orderId, at: new Date().toISOString() }).catch(() => undefined); }
        return;
      }
      const point: LatLng = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      const now = Date.now();
      if (!shouldSendLocation(last, now, last ? distanceMeters(last.point, point) : Infinity)) return;
      last = { point, at: now };

      const payload = {
        ...point,
        orderId,
        heading: position.coords.heading ?? undefined,
        speed: position.coords.speed ?? undefined,
        at: new Date(now).toISOString(),
      };

      void locationRepo.ping(payload).catch(() => {
        enqueue({ ...point, orderId, at: payload.at });
      });
      void flushQueue();
    },
  );

  return {
    stop: () => {
      subscription.remove();
      void flushQueue();
    },
  };
}
