import type { Zone } from "./types";

type RawZone = Partial<Zone> & {
  objectId?: string;
  id?: string;
  geometry?: unknown;
  polygonGeoJSON?: unknown;
  radiusMeters?: number | null;
};

function asPolygon(v: unknown): Zone["boundary"] {
  const g = v as { type?: string; coordinates?: unknown } | null | undefined;
  if (!g || g.type !== "Polygon" || !Array.isArray(g.coordinates)) return undefined;
  const rings = (g.coordinates as unknown[]).filter(
    (r): r is number[][] =>
      Array.isArray(r) && r.length >= 4 &&
      r.every((pt) => Array.isArray(pt) && typeof pt[0] === "number" && typeof pt[1] === "number"),
  );
  return rings.length ? { type: "Polygon", coordinates: rings } : undefined;
}

function radiusKmOf(z: RawZone): number | undefined {
  if (typeof z.radiusKm === "number" && z.radiusKm > 0) return z.radiusKm;
  if (typeof z.radiusMeters === "number" && z.radiusMeters > 0) return z.radiusMeters / 1000;
  return undefined;
}
type RawGroup = { governorateId?: string; governorateAr?: string; zones?: RawZone[] };

/**
 * Normalises /customer/zones into a flat list of areas. Accepts both the
 * current grouped shape (`[{ governorateAr, zones: [...] }]`) and a plain
 * array of areas, so the app keeps working whichever the server sends.
 */
export function flattenZones(items: unknown[]): Zone[] {
  const out: Zone[] = [];
  const seen = new Set<string>();
  const push = (z: RawZone, group?: RawGroup) => {
    const id = z._id ?? z.objectId;
    if (!id || !z.nameAr || z.deliverable === false || z.active === false || seen.has(id)) return;
    seen.add(id);
    out.push({
      _id: id,
      nameAr: z.nameAr,
      nameEn: z.nameEn,
      lat: typeof z.lat === "number" ? z.lat : undefined,
      lng: typeof z.lng === "number" ? z.lng : undefined,
      governorateId: z.governorateId ?? group?.governorateId,
      governorateAr: z.governorateAr ?? group?.governorateAr,
      deliverable: z.deliverable,
      active: z.active,
      boundary: asPolygon(z.boundary) ?? asPolygon(z.geometry) ?? asPolygon(z.polygonGeoJSON),
      radiusKm: radiusKmOf(z),
    });
  };
  for (const item of items ?? []) {
    const g = item as RawGroup & RawZone;
    if (Array.isArray(g.zones)) g.zones.forEach((z) => push(z, g));
    else push(g);
  }
  return out;
}

/** Groups areas by governorate, keeping server order. */
export function groupByGovernorate(zones: Zone[]) {
  const map = new Map<string, { name: string; zones: Zone[] }>();
  for (const z of zones) {
    const key = z.governorateAr ?? "مناطق أخرى";
    if (!map.has(key)) map.set(key, { name: key, zones: [] });
    const group = map.get(key);
    if (group) group.zones.push(z);
  }
  return [...map.values()];
}

function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Closest area to a point (areas without coordinates are skipped). */
export function nearestZone(lat: number, lng: number, zones: Zone[]): Zone | null {
  let best: Zone | null = null;
  let bestKm = Infinity;
  for (const z of zones) {
    if (typeof z.lat !== "number" || typeof z.lng !== "number") continue;
    const d = km({ lat, lng }, { lat: z.lat, lng: z.lng });
    if (d < bestKm) {
      bestKm = d;
      best = z;
    }
  }
  return best;
}
