import type { LatLng } from "./tile-math";

/** Never turn absent GPS values into a fabricated map position. */
export function trackingPoint(value: unknown): LatLng | null {
  if (!value || typeof value !== "object") return null;
  const p = value as { lat?: unknown; lng?: unknown; location?: { coordinates?: unknown[] } };
  const coords = p.location?.coordinates;
  const lat = p.lat ?? coords?.[1];
  const lng = p.lng ?? coords?.[0];
  if (lat == null || lng == null || lat === "" || lng === "" || typeof lat === "boolean" || typeof lng === "boolean") return null;
  const point = { lat: Number(lat), lng: Number(lng) };
  return Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180 ? point : null;
}

export function orderMapPoints(input: { pickup: boolean; address?: unknown; store?: unknown; rider?: unknown }) {
  return {
    destination: input.pickup ? null : trackingPoint(input.address),
    store: trackingPoint(input.store),
    rider: input.pickup ? null : trackingPoint(input.rider),
  };
}

/** Coordinate-only stream events must not erase the captain's contact details. */
export function mergeRiderPatch<T extends object>(previous: T | undefined, patch: Partial<T> | undefined): T | undefined {
  return patch ? { ...previous, ...patch } as T : previous;
}