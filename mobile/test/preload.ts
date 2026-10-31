import { mock } from "bun:test";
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
mock.module("react-native-mmkv", () => ({ MMKV: class MMKV {
  static saved = new Map<string, string>();
  getString(key: string) { return MMKV.saved.get(key); }
  set(key: string, value: string) { MMKV.saved.set(key, value); }
  delete(key: string) { MMKV.saved.delete(key); }
} }));
