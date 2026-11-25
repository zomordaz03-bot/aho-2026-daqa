import type { Store, Zone } from "./types";

type Point = { lat: number; lng: number };
const valid = (p?: Partial<Point> | null): p is Point =>
  !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng);

function km(a: Point, b: Point) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

const zoneOf = (s: Store) => (s.zoneId && typeof s.zoneId === "object" ? (s.zoneId as Zone) : null);
const zoneIdOf = (s: Store) => zoneOf(s)?._id ?? (typeof s.zoneId === "string" ? s.zoneId : undefined);

/** Every store stays listed; the customer's area and nearest stores come first. */
export function sortStoresByNearest(stores: Store[], origin?: Partial<Point> | null, customerZoneId?: string): Store[] {
  const rank = (s: Store) => {
    const same = customerZoneId && zoneIdOf(s) === customerZoneId ? 0 : 1;
    const z = zoneOf(s);
    const pos = valid(s) ? s : valid(z) ? z : null;
    const dist = valid(origin) && pos ? km(origin, pos) : Number.POSITIVE_INFINITY;
    return { same, dist };
  };
  return stores
    .map((s, i) => ({ s, i, ...rank(s) }))
    .sort((a, b) => a.same - b.same || a.dist - b.dist || a.i - b.i)
    .map((x) => x.s);
}
