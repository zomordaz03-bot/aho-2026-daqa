import * as SecureStore from "expo-secure-store";
import { KEYS, storage } from "./storage";

/**
 * Credentials live in Android Keystore / Apple Keychain, never MMKV.
 * No application-wide encryption key or biometric requirement can interrupt renewal.
 */
const options = { keychainService: "aho.credentials.v2", keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export function secureGetJSON<T>(key: string): T | null {
  const raw = SecureStore.getItem(key, options);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function secureSetJSON(key: string, value: unknown) {
  SecureStore.setItem(key, JSON.stringify(value), options);
}

export function secureRemove(key: string) {
  // SecureStore only exposes asynchronous removal; a synchronous tombstone
  // immediately makes credentials unreadable, including after process death.
  SecureStore.setItem(key, "null", options);
}

/** Retires insecure legacy credentials without importing them. */
export function migrateLegacySecrets() {
  // Never trust credentials from the retired shared/static-key stores.
  // The first security upgrade requires one new login; subsequent ones persist.
  storage.delete(KEYS.tokens);
}
