import { api, auth } from "./api";
import { WEB_BRIDGE_URL } from "./connection-config";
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

/** Raster tile template consumed by the built-in TileMap. */
export function tileUrlTemplate(dark = false) {
  return `${MAPS_PROXY_URL}/api/public/maps/tiles/{z}/{x}/{y}@2x?style=${dark ? "dark" : "streets"}&v=ar1`;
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
