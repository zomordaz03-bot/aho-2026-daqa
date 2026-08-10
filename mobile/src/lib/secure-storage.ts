import { MMKV } from "react-native-mmkv";
import { KEYS, storage } from "./storage";

/**
 * Encrypted MMKV instance used for anything credential-like (auth tokens,
 * push token). Kept separate from the general app store so clearing the
 * session never touches cart/prefs data.
 */
export const secureStorage = new MMKV({
  id: "aho.secure",
  encryptionKey: "aho-secure-store-v1",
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

/** Moves tokens written by older builds into the encrypted store, once. */
export function migrateLegacySecrets() {
  const legacy = storage.getString(KEYS.tokens);
  if (!legacy) return;
  if (!secureStorage.getString(KEYS.tokens)) secureStorage.set(KEYS.tokens, legacy);
  storage.delete(KEYS.tokens);
}
