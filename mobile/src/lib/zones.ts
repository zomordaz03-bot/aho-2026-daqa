import type { Zone } from "./types";

type RawZone = Partial<Zone> & {
  objectId?: string;
  id?: string;
  geometry?: unknown;
  polygonGeoJSON?: unknown;
  polygon?: unknown;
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

/** Server `polygon`: plain [lat, lng] pairs → GeoJSON ring ([lng, lat], closed). */
function fromLatLngPairs(v: unknown): Zone["boundary"] {
  if (!Array.isArray(v) || v.length < 3) return undefined;
  if (!v.every((p) => Array.isArray(p) && typeof p[0] === "number" && typeof p[1] === "number")) return undefined;
  const ring = (v as number[][]).map(([lat, lng]) => [lng, lat]);
  const [f, l] = [ring[0], ring[ring.length - 1]];
  if (f[0] !== l[0] || f[1] !== l[1]) ring.push([f[0], f[1]]);
  return { type: "Polygon", coordinates: [ring] };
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
      boundary: asPolygon(z.boundary) ?? asPolygon(z.geometry) ?? asPolygon(z.polygonGeoJSON) ?? asPolygon(z.polygon) ?? fromLatLngPairs(z.polygon),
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
