import { mock } from "bun:test";
// Stubs so the RN module graph can be imported inside plain Bun.
mock.module("react-native", () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));
mock.module("react", () => ({ useEffect: () => {}, useRef: (v: unknown) => ({ current: v }), useState: (v: unknown) => [v, () => {}], useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }));
mock.module("expo-constants", () => ({ default: { expoConfig: { extra: {} } } }));
mock.module("react-native-mmkv", () => ({ MMKV: class { getString() { return undefined; } set() {} delete() {} } }));
