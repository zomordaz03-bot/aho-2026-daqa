import { mock } from "bun:test";
import { onlineManager, focusManager, QueryClient } from "@tanstack/query-core";
mock.module("@tanstack/react-query", () => ({ onlineManager, focusManager, QueryClient, queryOptions: <T>(options: T) => options, infiniteQueryOptions: <T>(options: T) => options }));
// Stubs so the RN module graph can be imported inside plain Bun.
mock.module("react-native", () => ({
  AppState: { addEventListener: () => ({ remove() {} }) },
  I18nManager: { isRTL: true, allowRTL: () => {}, forceRTL: () => {} },
  Platform: { OS: "ios", select: (o: Record<string, unknown>) => o.ios },
  Text: (p: { children?: unknown }) => p?.children ?? null,
  TextInput: () => null,
}));
// Every hook a lib module imports at module scope has to exist here, or Bun
// fails the import with "Export named 'useX' not found".
mock.module("react", () => ({
  default: {},
  useEffect: () => {},
  useCallback: <T>(v: T) => v,
  useMemo: <T>(fn: () => T) => fn(),
  useReducer: <T>(reducer: unknown, init: T) => [init, () => {}],
  useLayoutEffect: () => {},
  useRef: (v: unknown) => ({ current: v }),
  useState: (v: unknown) => [v, () => {}],
  useSyncExternalStore: (_s: unknown, get: () => unknown) => get(),
}));
mock.module("expo-constants", () => ({ default: { expoConfig: { extra: {} } } }));
// The native security plugin requires Expo build tooling that is not installed
// in the sandbox; the manifest hook is stubbed so its own test can load it.
mock.module("expo/config-plugins", () => ({
  withAndroidManifest: (config: unknown, fn: (c: unknown) => unknown) => fn(config),
  withMainApplication: (config: unknown, fn: (c: unknown) => unknown) => fn(config),
}));
const secrets = new Map<string, string>();
mock.module("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 4,
  getItem: (key: string) => secrets.get(key) ?? null,
  setItem: (key: string, value: string) => secrets.set(key, value),
}));
mock.module("react-native-mmkv", () => ({ MMKV: class MMKV {
  static saved = new Map<string, string>();
  getString(key: string) { return MMKV.saved.get(key); }
  getAllKeys() { return [...MMKV.saved.keys()]; }
  getBoolean(key: string) { return MMKV.saved.get(key) === "true"; }
  getNumber(key: string) { const value = MMKV.saved.get(key); return value === undefined ? undefined : Number(value); }
  set(key: string, value: string | boolean | number) { MMKV.saved.set(key, String(value)); }
  delete(key: string) { MMKV.saved.delete(key); }
} }));
