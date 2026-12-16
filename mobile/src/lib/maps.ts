import { api, auth } from "./api";
import { OFFICIAL_API_URL, WEB_BRIDGE_URL } from "./connection-config";
import { createMapConfigCache } from "../../../shared/map-config";
import { addressSearchParams, type AddressSuggestion } from "../../../shared/address-search";

export async function searchAddresses(query: string, point: LatLng | null, signal: AbortSignal): Promise<AddressSuggestion[]> {
  const body = await api<{ suggestions: AddressSuggestion[] }>(`/api/public/maps/search?${addressSearchParams(query, point)}`, { destination: "bridge", signal });
  return body.suggestions;
}

/**
 * Maps layer for the native app.
 *
 * The Mapbox access token is NEVER shipped inside the bundle: tiles and
 * routing both go through the AHO maps proxy, which injects the token
 * server-side. That keeps the token rotatable without a new app release.
 */
export const MAPS_PROXY_URL = WEB_BRIDGE_URL;

export type LatLng = { lat: number; lng: number };

/**
 * Signed-in customers load tiles from the official server (it holds the
 * Mapbox token and the Arabic styles). Guests have no official token, so
 * they keep the public bridge route.
 */
export function officialTileTemplate(style: "streets" | "dark", version = "1") {
  return `${OFFICIAL_API_URL}/customer/maps/tiles/{z}/{x}/{y}@2x?style=${style}&v=${encodeURIComponent(version)}`;
}
const officialVersion: Partial<Record<"streets" | "dark", string>> = {};
const DEFAULT_ATTRIBUTION = "© Mapbox © OpenStreetMap";
const officialAttribution: Partial<Record<"streets" | "dark", string>> = {};

/** Credit line for whichever provider the server uses (Google or Mapbox); plain text only. */
export function tileAttribution(dark = false) {
  const style = dark ? "dark" : "streets";
  return (signedIn() && officialAttribution[style]) || DEFAULT_ATTRIBUTION;
}
const signedIn = () => Boolean(auth.get()?.accessToken);

/** Raster tile template consumed by the built-in TileMap. */
export function tileUrlTemplate(dark = false) {
  const style = dark ? "dark" : "streets";
  if (signedIn()) return officialTileTemplate(style, officialVersion[style]);
  return `${MAPS_PROXY_URL}${configCache.get(style).tileTemplate}`;
}

const configCache = createMapConfigCache();
export async function refreshTileTemplate(dark = false) {
  const style = dark ? "dark" : "streets";
  if (signedIn()) {
    try {
      const body = await api<{ version?: unknown; attribution?: unknown }>(`/customer/maps/config?style=${style}`, { cache: "no-store", timeoutMs: 8000 });
      if (typeof body?.version === "string" && body.version.length <= 64) officialVersion[style] = body.version;
      if (typeof body?.attribution === "string" && body.attribution.length > 0 && body.attribution.length <= 120 && !/[<>]/.test(body.attribution)) {
        officialAttribution[style] = body.attribution;
      }
    } catch { /* keep the last version; tiles still load with it */ }
    return officialTileTemplate(style, officialVersion[style]);
  }
  const config = await configCache.refresh(style, () => api(`/api/public/maps/config?style=${style}`, {
    destination: "bridge", authenticated: false, cache: "no-store", timeoutMs: 8000,
  }));
  return `${MAPS_PROXY_URL}${config.tileTemplate}`;
}

export interface DirectionsResult {
  distanceKm: number;
  etaMinutes: number;
  route: LatLng[];
}

/** Street-accurate courier route + live ETA. Returns null on any failure. */
export async function fetchDirections(
  from: LatLng,
  to: LatLng,
  signal?: AbortSignal,
): Promise<DirectionsResult | null> {
  const qs = `from=${from.lng},${from.lat}&to=${to.lng},${to.lat}`;
  try {
    return await api<DirectionsResult>(`/api/public/maps/directions?${qs}`, { destination: "bridge", ...(signal ? { signal } : {}) });
  } catch {
    return null;
  }
}

export function mapHeaders(): Record<string, string> {
  const token = auth.get()?.accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
