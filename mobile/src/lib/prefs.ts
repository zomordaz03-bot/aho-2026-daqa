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
 * Applies the writing direction for the stored language.
 * Returns true when the native layout direction actually changed — the caller
 * should then ask the user to restart so RN can re-render mirrored layouts.
 */
export function applyDirection(_lang: Language = getLanguage()): boolean {
  // Layout stays right-to-left for both languages so switching is instant —
  // flipping the native direction would force an app restart.
  const shouldRTL = true;
  if (I18nManager.isRTL === shouldRTL) return false;
  try {
    I18nManager.allowRTL(shouldRTL);
    I18nManager.forceRTL(shouldRTL);
    return true;
  } catch {
    return false;
  }
}

export function setLanguage(lang: Language): boolean {
  storage.set(KEYS.language, lang);
  emit();
  return applyDirection(lang);
}

export function usePrefs() {
  const theme = useSyncExternalStore(subscribe, getThemeMode, getThemeMode);
  const language = useSyncExternalStore(subscribe, getLanguage, getLanguage);
  const t = useCallback((ar: string, en: string) => (language === "ar" ? ar : en), [language]);
  return { theme, language, setThemeMode, setLanguage, t, isRTL: language === "ar" };
}
