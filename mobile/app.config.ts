import type { ExpoConfig } from "expo/config";

import base from "./app.json";

/**
 * Runtime configuration for the AHO native app.
 * Environment-specific values are injected at build time so the same source
 * tree ships to staging and production without edits (see .env.example).
 */
const API_URL = process.env.AHO_API_URL ?? base.expo.extra.apiUrl;
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID ?? base.expo.extra.eas.projectId;
const GOOGLE_MAPS_ANDROID_KEY =
  process.env.GOOGLE_MAPS_ANDROID_KEY ?? base.expo.android.config.googleMaps.apiKey;
const GOOGLE_MAPS_IOS_KEY = process.env.GOOGLE_MAPS_IOS_KEY ?? "";
// Mapbox tiles/routing are proxied by the AHO web backend so no map token ships in the app.
const MAPS_PROXY_URL = process.env.AHO_MAPS_PROXY_URL ?? "https://aho-2026-daqa.lovable.app";

const config: ExpoConfig = {
  ...(base.expo as unknown as ExpoConfig),
  android: {
    ...(base.expo.android as object),
    config: { googleMaps: { apiKey: GOOGLE_MAPS_ANDROID_KEY } },
  },
  ios: {
    ...(base.expo.ios as object),
    config: {
      usesNonExemptEncryption: false,
      googleMapsApiKey: GOOGLE_MAPS_IOS_KEY || undefined,
    },
  },
  extra: {
    ...base.expo.extra,
    apiUrl: API_URL,
    mapsProxyUrl: MAPS_PROXY_URL,
    eas: { projectId: EAS_PROJECT_ID },
  },
};

export default config;
