import { MMKV } from "react-native-mmkv";

/** Non-secret app data; account-specific keys never cross account boundaries. */
const raw = new MMKV({ id: "aho" });
let owner = raw.getString("account.owner.v2") ?? "guest";
let generation = 0;
const accountListeners = new Set<() => void>();
const isPrivate = (key: string) => /^(cart\.|favorites\.|prefs\.address|addresses\.|actions\.queue\.|order\.cache\.|cache\.v1\.|geo\.|push\.(token|pending|handled)|deeplink\.|notification\.)/.test(key);
const scoped = (key: string) => isPrivate(key) ? `account.v2.${encodeURIComponent(owner)}.${key}` : key;

export const accountOwner = () => owner;
export const accountGeneration = () => generation;
export function onAccountChange(listener: () => void) {
  accountListeners.add(listener);
  return () => { accountListeners.delete(listener); };
}
export function clearAccountData(nextOwner = "guest") {
  for (const key of raw.getAllKeys()) {
    if (key.startsWith("account.v2.") || isPrivate(key)) raw.delete(key);
  }
  owner = nextOwner;
  raw.set("account.owner.v2", owner);
  generation++;
  accountListeners.forEach((listener) => listener());
}
export function bindAccount(nextOwner: string) {
  if (nextOwner === owner) return;
  // A guest's unfinished products can follow their first login, never another account's data.
  const guestCart = owner === "guest" ? raw.getString(scoped("cart.v3")) : undefined;
  clearAccountData(nextOwner);
  if (guestCart) {
    storage.set("cart.v3", guestCart);
    accountListeners.forEach((listener) => listener());
  }
}
export const storage = {
  getString: (key: string) => raw.getString(scoped(key)),
  getBoolean: (key: string) => raw.getBoolean(scoped(key)),
  getNumber: (key: string) => raw.getNumber(scoped(key)),
  set: (key: string, value: string | number | boolean) => raw.set(scoped(key), value),
  delete: (key: string) => raw.delete(scoped(key)),
  getAllKeys: () => raw.getAllKeys().filter((key) => !key.startsWith("account.v2.") || key.startsWith(`account.v2.${encodeURIComponent(owner)}.`)).map((key) => key.startsWith("account.v2.") ? key.slice(`account.v2.${encodeURIComponent(owner)}.`.length) : key),
};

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
  /** The customer chose "browse as a visitor" on the login screen. */
  guest: "app.guest",
  cart: "cart.v2",
  favorites: "favorites.v1",
  theme: "prefs.theme",
  language: "prefs.language",
  address: "prefs.address",
  addresses: "addresses.v1",
  pushToken: "push.token",
  deviceId: "device.id",
} as const;
