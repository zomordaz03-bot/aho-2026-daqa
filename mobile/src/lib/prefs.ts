import { useCallback, useSyncExternalStore } from "react";
import { KEYS, storage } from "./storage";

export type ThemeMode = "light" | "dark" | "system";
export type Language = "ar" | "en";

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getThemeMode(): ThemeMode {
  return (storage.getString(KEYS.theme) as ThemeMode) ?? "system";
}
export function setThemeMode(mode: ThemeMode) {
  storage.set(KEYS.theme, mode);
  emit();
}
export function getLanguage(): Language {
  return (storage.getString(KEYS.language) as Language) ?? "ar";
}
export function setLanguage(lang: Language) {
  storage.set(KEYS.language, lang);
  emit();
}

export function usePrefs() {
  const theme = useSyncExternalStore(subscribe, getThemeMode, getThemeMode);
  const language = useSyncExternalStore(subscribe, getLanguage, getLanguage);
  const t = useCallback(
    (ar: string, en: string) => (language === "ar" ? ar : en),
    [language],
  );
  return { theme, language, setThemeMode, setLanguage, t, isRTL: language === "ar" };
}
