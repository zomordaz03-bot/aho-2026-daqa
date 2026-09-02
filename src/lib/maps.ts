/** Shared map helpers. The Mapbox token lives server-side only. */

export interface LatLng {
  lat: number;
  lng: number;
}

/** Same-origin raster tile template served by our Mapbox proxy. */
export function tileTemplate(theme: "light" | "dark" = "light") {
  return `/api/public/maps/tiles/{z}/{x}/{y}@2x?style=${theme === "dark" ? "dark" : "streets"}`;
}

export interface DirectionsResult {
  distanceKm: number;
  etaMinutes: number;
  route: LatLng[];
}

export async function fetchDirections(
  from: LatLng,
  to: LatLng,
  baseUrl = "",
): Promise<DirectionsResult | null> {
  const qs = `from=${from.lng},${from.lat}&to=${to.lng},${to.lat}`;
  try {
    const res = await fetch(`${baseUrl}/api/public/maps/directions?${qs}`);
    if (!res.ok) return null;
    return (await res.json()) as DirectionsResult;
  } catch {
    return null;
  }
}
