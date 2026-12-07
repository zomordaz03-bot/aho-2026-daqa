/**
 * Web-Mercator helpers for the built-in tile map (no native map SDK, so no
 * Google Maps key is needed and nothing can crash the app natively).
 */
export type LatLng = { lat: number; lng: number };
export type Px = { x: number; y: number };

export const TILE = 256;
export const MIN_ZOOM = 3;
export const MAX_ZOOM = 18;

const clampLat = (lat: number) => Math.max(-85.0511, Math.min(85.0511, lat));

/** Coordinates → world pixels at a zoom level. */
export function project(p: LatLng, zoom: number): Px {
  const size = TILE * 2 ** zoom;
  const lat = (clampLat(p.lat) * Math.PI) / 180;
  return {
    x: ((p.lng + 180) / 360) * size,
    y: ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * size,
  };
}

/** World pixels at a zoom level → coordinates. */
export function unproject(px: Px, zoom: number): LatLng {
  const size = TILE * 2 ** zoom;
  const lng = (px.x / size) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * px.y) / size;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

/** Largest zoom that keeps every point inside a width×height box (with padding). */
export function fitZoom(points: LatLng[], width: number, height: number, padding = 48, maxZoom = 16): number {
  if (points.length < 2 || width <= 0 || height <= 0) return maxZoom;
  for (let z = maxZoom; z >= MIN_ZOOM; z--) {
    const px = points.map((p) => project(p, z));
    const xs = px.map((p) => p.x);
    const ys = px.map((p) => p.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    if (w <= width - padding * 2 && h <= height - padding * 2) return z;
  }
  return MIN_ZOOM;
}

/** Midpoint of the bounding box of the points, in world pixels. */
export function centerOf(points: LatLng[], zoom: number): Px {
  const px = points.map((p) => project(p, zoom));
  const xs = px.map((p) => p.x);
  const ys = px.map((p) => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/** Tiles needed to cover a viewport whose top-left is at `origin` (world px). */
export function visibleTiles(origin: Px, width: number, height: number, zoom: number) {
  const max = 2 ** zoom;
  const out: { x: number; y: number; left: number; top: number }[] = [];
  const x0 = Math.floor(origin.x / TILE);
  const y0 = Math.floor(origin.y / TILE);
  const x1 = Math.floor((origin.x + width) / TILE);
  const y1 = Math.floor((origin.y + height) / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    if (ty < 0 || ty >= max) continue;
    for (let tx = x0; tx <= x1; tx++) {
      const wrapped = ((tx % max) + max) % max;
      out.push({ x: wrapped, y: ty, left: tx * TILE - origin.x, top: ty * TILE - origin.y });
    }
  }
  return out;
}

/** One surrounding ring, excluding visible tiles; no adjacent zoom downloads. */
export function surroundingTiles(origin: Px, width: number, height: number, zoom: number) {
  const visible = new Set(visibleTiles(origin, width, height, zoom).map(t => `${t.x}/${t.y}`));
  return visibleTiles({ x: origin.x - TILE, y: origin.y - TILE }, width + 2 * TILE, height + 2 * TILE, zoom)
    .filter(t => !visible.has(`${t.x}/${t.y}`));
}

/** Straight-line distance in km (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
