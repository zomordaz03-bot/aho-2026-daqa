import { DevSettings, I18nManager } from "react-native";
import * as Updates from "expo-updates";
import { applyDirection, type Language } from "./prefs";
import { storage } from "./storage";

const RELOAD_GUARD = "prefs.directionReload";
const GUARD_MS = 60_000;

/**
 * Icon names in screens are written for the Arabic (RTL) layout. In English
 * (LTR) the horizontal arrows and chevrons point the other way.
 */
const MIRRORED: Record<string, string> = {
  "arrow-left": "arrow-right",
  "arrow-right": "arrow-left",
  "chevron-left": "chevron-right",
  "chevron-right": "chevron-left",
};
export function dirIcon<T extends string>(rtlName: T, nativeRTL = I18nManager.isRTL): T {
  return (nativeRTL ? rtlName : MIRRORED[rtlName] ?? rtlName) as T;
}

/** Restarts the JS bundle so React Native picks up the persisted direction. */
export async function reloadForDirection(): Promise<void> {
  try {
    await Updates.reloadAsync();
  } catch {
    // Development builds without expo-updates fall back to the dev reload.
    DevSettings.reload();
  }
}

/**
 * Startup check: when the saved language's direction differs from the running
 * layout (an upgrade from the old always-RTL app, or a reload that failed),
 * reload once. The guard stops a reload loop if the native layer ignores it.
 */
export function ensureStartupDirection(lang?: Language): void {
  if (!applyDirection(lang)) {
    storage.delete(RELOAD_GUARD);
    return;
  }
  const last = Number(storage.getString(RELOAD_GUARD) ?? 0);
  if (Date.now() - last < GUARD_MS) return;
  storage.set(RELOAD_GUARD, String(Date.now()));
  void reloadForDirection();
}
