import { mock } from "bun:test";
// Stubs so the RN module graph can be imported inside plain Bun.
mock.module("react-native", () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));
mock.module("react", () => ({ useEffect: () => {}, useRef: (v: unknown) => ({ current: v }), useState: (v: unknown) => [v, () => {}], useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }));
mock.module("expo-constants", () => ({ default: { expoConfig: { extra: {} } } }));
mock.module("react-native-mmkv", () => ({ MMKV: class MMKV {
  static saved = new Map<string, string>();
  getString(key: string) { return MMKV.saved.get(key); }
  set(key: string, value: string) { MMKV.saved.set(key, value); }
  delete(key: string) { MMKV.saved.delete(key); }
} }));
