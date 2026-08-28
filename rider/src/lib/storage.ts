import { MMKV } from "react-native-mmkv";

/** General (non-secret) app storage for the rider app. */
export const storage = new MMKV({ id: "aho.rider" });

export const KEYS = {
  tokens: "auth.tokens",
  profile: "rider.profile",
  shift: "rider.shift",
  pushToken: "push.token",
  queue: "location.queue",
  cache: "cache.",
} as const;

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
