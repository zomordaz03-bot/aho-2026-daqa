export interface CoverageZone {
  _id: string; nameAr: string; governorateAr?: string | undefined;
  deliverable?: boolean | undefined; active?: boolean | undefined;
  lat?: number | undefined; lng?: number | undefined; radiusKm?: number | undefined;
  boundary?: { type: "Polygon"; coordinates: number[][][] } | undefined;
}
type Zone = CoverageZone;

export type Point = { lat: number; lng: number };
export function isOpenZone(zone: Zone) {
  return zone.deliverable !== false && zone.active !== false;
}
function inRing(point: Point, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]; const b = ring[j];
    if (!a || !b || a.length < 2 || b.length < 2) continue;
    const ax = a[0]!; const ay = a[1]!; const bx = b[0]!; const by = b[1]!;
    const cross = (point.lng - ax) * (by - ay) - (point.lat - ay) * (bx - ax);
    if (Math.abs(cross) < 1e-10 && point.lng >= Math.min(ax, bx) && point.lng <= Math.max(ax, bx) && point.lat >= Math.min(ay, by) && point.lat <= Math.max(ay, by)) return true;
    if ((ay > point.lat) !== (by > point.lat) && point.lng < (bx - ax) * (point.lat - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}
export function containsPoint(zone: Zone, point: Point): boolean {
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) return false;
  if (zone.boundary?.type === "Polygon") {
    const [outer, ...holes] = zone.boundary.coordinates;
    return Boolean(outer && outer.length >= 4 && inRing(point, outer) && !holes.some((hole) => inRing(point, hole)));
  }
  if (typeof zone.lat !== "number" || typeof zone.lng !== "number" || !zone.radiusKm || zone.radiusKm <= 0) return false;
  const rad = (x: number) => x * Math.PI / 180;
  const h = Math.sin(rad(point.lat - zone.lat) / 2) ** 2 + Math.cos(rad(point.lat)) * Math.cos(rad(zone.lat)) * Math.sin(rad(point.lng - zone.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h))) <= zone.radiusKm;
}
export function zoneAtPoint(point: Point, zones: Zone[]): Zone | null {
  return zones.find((zone) => isOpenZone(zone) && containsPoint(zone, point)) ?? null;
}
export function addressCoverageError(zoneId: string, point: Point, zones: Zone[]): string | null {
  const zone = zones.find((z) => z._id === zoneId && isOpenZone(z));
  if (!zone) return "المنطقة دي مش مفتوحة للتوصيل حاليًا. اختار منطقة متاحة.";
  if (!zone.boundary && !zone.radiusKm) return "حدود التوصيل للمنطقة دي مش متاحة دلوقتي. حاول تاني لاحقًا أو كلم خدمة العملاء.";
  return containsPoint(zone, point) ? null : "المكان اللي حددته خارج منطقة التوصيل المفتوحة. اختار مكان داخل المنطقة الخضراء.";
}