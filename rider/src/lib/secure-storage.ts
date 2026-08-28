import { MMKV } from "react-native-mmkv";

/**
 * Encrypted store for credentials (auth tokens, push token).
 * Kept separate from the general store so signing out never wipes prefs.
 */
export const secureStorage = new MMKV({
  id: "aho.rider.secure",
  encryptionKey: "aho-rider-secure-store-v1",
});

export function secureGetJSON<T>(key: string): T | null {
  const raw = secureStorage.getString(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function secureSetJSON(key: string, value: unknown) {
  secureStorage.set(key, JSON.stringify(value));
}

export function secureRemove(key: string) {
  secureStorage.delete(key);
}
