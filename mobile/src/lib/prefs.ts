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

/** Arabic lays out right-to-left; English lays out left-to-right. */
export function directionFor(lang: Language): "rtl" | "ltr" {
  return lang === "ar" ? "rtl" : "ltr";
}

/**
 * Persist React Native's layout direction for the saved language. Native code
 * reads the persisted flags at startup, so the change shows after a reload.
 * English also disallows RTL, otherwise an Arabic device locale keeps it mirrored.
 * Returns true when the running layout does not match yet (a reload is needed).
 */
export function applyDirection(lang: Language = getLanguage()): boolean {
  const rtl = directionFor(lang) === "rtl";
  try {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
    return I18nManager.isRTL !== rtl;
  } catch {
    return false;
  }
}

/**
 * Saves the language and persists its direction. Returns true when the layout
 * direction changed and the app must reload to show it.
 */
export function setLanguage(lang: Language): boolean {
  storage.set(KEYS.language, lang);
  const needsReload = applyDirection(lang);
  emit();
  return needsReload;
}

export function usePrefs() {
  const theme = useSyncExternalStore(subscribe, getThemeMode, getThemeMode);
  const language = useSyncExternalStore(subscribe, getLanguage, getLanguage);
  const t = useCallback((ar: string, en: string) => (language === "ar" ? ar : en), [language]);
  return { theme, language, setThemeMode, setLanguage, t, isRTL: directionFor(language) === "rtl" };
}
