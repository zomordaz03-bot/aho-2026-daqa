/** Delivery-area shape from the server, in whichever form it arrives, as one GeoJSON polygon. */
export type ZonePolygon = { type: "Polygon"; coordinates: number[][][] };

export function asPolygon(v: unknown): ZonePolygon | undefined {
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
export function fromLatLngPairs(v: unknown): ZonePolygon | undefined {
  if (!Array.isArray(v) || v.length < 3) return undefined;
  if (!v.every((p) => Array.isArray(p) && typeof p[0] === "number" && typeof p[1] === "number")) return undefined;
  const ring = (v as number[][]).map(([lat, lng]) => [lng!, lat!]);
  const f = ring[0]!;
  const l = ring[ring.length - 1]!;
  if (f[0] !== l[0] || f[1] !== l[1]) ring.push([f[0]!, f[1]!]);
  return { type: "Polygon", coordinates: [ring] };
}

export function zoneBoundary(z: { boundary?: unknown; geometry?: unknown; polygonGeoJSON?: unknown; polygon?: unknown }): ZonePolygon | undefined {
  return asPolygon(z.boundary) ?? asPolygon(z.geometry) ?? asPolygon(z.polygonGeoJSON) ?? asPolygon(z.polygon) ?? fromLatLngPairs(z.polygon);
}

/** A circle zone (centre + radius) as a 64-point polygon, for map layers that only draw polygons. */
export function circlePolygon(lat: number, lng: number, radiusKm: number, steps = 64): ZonePolygon {
  const ring: number[][] = [];
  const dLat = radiusKm / 110.574;
  const dLng = radiusKm / (111.32 * Math.cos(lat * Math.PI / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    ring.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return { type: "Polygon", coordinates: [ring] };
}
