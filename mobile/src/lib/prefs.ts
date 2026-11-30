import { useCallback, useSyncExternalStore } from "react";
import { I18nManager } from "react-native";
import { KEYS, storage } from "./storage";

export type ThemeMode = "light" | "dark" | "system";
export type Language = "ar" | "en";

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}
export function subscribePrefs(l: () => void) {
  return subscribe(l);
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getThemeMode(): ThemeMode {
  return (storage.getString(KEYS.theme) as ThemeMode) ?? "light";
}
export function setThemeMode(mode: ThemeMode) {
  storage.set(KEYS.theme, mode);
  emit();
}
export function getLanguage(): Language {
  return (storage.getString(KEYS.language) as Language) ?? "ar";
}

/**
 * Layout direction is independent of translation and device language.
 * Always persist the override, even when the current locale already is RTL.
 */
export function applyDirection(_lang: Language = getLanguage()): boolean {
  const changed = !I18nManager.isRTL;
  try {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(true);
    return changed;
  } catch {
    return false;
  }
}

export function setLanguage(lang: Language): boolean {
  storage.set(KEYS.language, lang);
  emit();
  return false;
}

export function usePrefs() {
  const theme = useSyncExternalStore(subscribe, getThemeMode, getThemeMode);
  const language = useSyncExternalStore(subscribe, getLanguage, getLanguage);
  const t = useCallback((ar: string, en: string) => (language === "ar" ? ar : en), [language]);
  return { theme, language, setThemeMode, setLanguage, t, isRTL: true };
}
