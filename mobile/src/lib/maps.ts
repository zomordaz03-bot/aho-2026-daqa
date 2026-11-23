import Constants from "expo-constants";
import { auth } from "./api";

/**
 * Maps layer for the native app.
 *
 * The Mapbox access token is NEVER shipped inside the bundle: tiles and
 * routing both go through the AHO maps proxy, which injects the token
 * server-side. That keeps the token rotatable without a new app release.
 */
const extra = Constants.expoConfig?.extra as { mapsProxyUrl?: string } | undefined;

export const MAPS_PROXY_URL = extra?.mapsProxyUrl?.startsWith("https://") ? extra.mapsProxyUrl : "https://aho-server.online";

export type LatLng = { lat: number; lng: number };

/** Raster tile template consumed by react-native-maps <UrlTile />. */
export function tileUrlTemplate(dark = false) {
  return `${MAPS_PROXY_URL}/api/public/maps/tiles/{z}/{x}/{y}@2x?style=${dark ? "dark" : "streets"}`;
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
    const res = await fetch(`${MAPS_PROXY_URL}/api/public/maps/directions?${qs}`, { signal, headers: mapHeaders() });
    if (!res.ok) return null;
    return (await res.json()) as DirectionsResult;
  } catch {
    return null;
  }
}

export function mapHeaders(): Record<string, string> {
  const token = auth.get()?.accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
