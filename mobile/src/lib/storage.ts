import { MMKV } from "react-native-mmkv";

/** Single MMKV instance — synchronous, encrypted-at-rest local storage. */
export const storage = new MMKV({ id: "aho" });

export function getJSON<T>(key: string): T | null {
  const raw = storage.getString(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setJSON(key: string, value: unknown) {
  storage.set(key, JSON.stringify(value));
}

export function remove(key: string) {
  storage.delete(key);
}

export const KEYS = {
  tokens: "auth.tokens",
  onboarded: "app.onboarded",
  cart: "cart.v2",
  favorites: "favorites.v1",
  theme: "prefs.theme",
  language: "prefs.language",
  address: "prefs.address",
  addresses: "addresses.v1",
  pushToken: "push.token",
  deviceId: "device.id",
} as const;
