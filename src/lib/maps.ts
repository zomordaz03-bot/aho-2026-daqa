/** Shared map helpers. The Mapbox token lives server-side only. */
import { createMapConfigCache } from "../../shared/map-config";
import { addressSearchParams, type AddressSuggestion } from "../../shared/address-search";

export async function searchAddresses(query: string, point: LatLng | null, signal: AbortSignal): Promise<AddressSuggestion[]> {
  const response = await fetch(`/api/public/maps/search?${addressSearchParams(query, point)}`, { headers: mapHeaders(), signal, cache: "no-store" });
  if (!response.ok) throw new Error("Address search unavailable");
  const body = await response.json() as { suggestions: AddressSuggestion[] };
  return body.suggestions;
}

export interface LatLng {
  lat: number;
  lng: number;
}

/** Same-origin raster tile template served by our Mapbox proxy. */
export function tileTemplate(theme: "light" | "dark" = "light") {
  return configCache.get(theme === "dark" ? "dark" : "streets").tileTemplate;
}

const configCache = createMapConfigCache();
export async function refreshTileTemplate(theme: "light" | "dark" = "light") {
  const style = theme === "dark" ? "dark" : "streets";
  const config = await configCache.refresh(style, async () => {
    const response = await fetch(`/api/public/maps/config?style=${style}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Map config unavailable");
    return response.json();
  });
  return config.tileTemplate;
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
    const res = await fetch(`${baseUrl}/api/public/maps/directions?${qs}`, { headers: baseUrl && new URL(baseUrl, window.location.origin).origin !== window.location.origin ? {} : mapHeaders() });
    if (!res.ok) return null;
    return (await res.json()) as DirectionsResult;
  } catch {
    return null;
  }
}

/** Credentials are attached only to our own map URLs, never third-party sources. */
export function mapHeaders(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem("aho_auth_tokens");
    const token = raw ? (JSON.parse(raw) as { accessToken?: string }).accessToken : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}
