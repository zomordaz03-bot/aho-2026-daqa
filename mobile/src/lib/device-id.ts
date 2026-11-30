import { Platform } from "react-native";
import { storage, KEYS } from "./storage";

/**
 * Stable device fingerprint sent as `X-Device-Id` on every API call so the
 * backend can cap offer usage per device (not just per account). Android ID
 * survives reinstalls for the same signing key; falls back to a stored id.
 */
let cached: string | null = null;

function nativeId(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const App = require("expo-application");
    if (Platform.OS === "android") {
      const id = App.getAndroidId?.();
      return id ? `android-${id}` : null;
    }
  } catch {
    /* module missing in older binaries */
  }
  return null;
}

export function getDeviceId(): string {
  if (cached) return cached;
  let id = nativeId() ?? storage.getString(KEYS.deviceId) ?? null;
  if (!id) id = `${Platform.OS}-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  storage.set(KEYS.deviceId, id);
  cached = id;
  return id;
}
