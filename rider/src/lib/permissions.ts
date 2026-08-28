import * as Location from "expo-location";
import { AppState, Linking, Platform } from "react-native";
import { createLogger } from "./logger";

/**
 * GPS permission state machine for the rider app.
 *
 * Two separate grants are needed:
 *  - foreground: required to accept an order at all,
 *  - background: required to keep streaming while the phone is locked or the
 *    app is in another screen. Android 11+ only offers "Allow all the time"
 *    from the system settings page, so a denial must be recoverable.
 */

const logger = createLogger("permissions");

export type PermissionLevel = "none" | "foreground" | "background";
export type PermissionState = {
  level: PermissionLevel;
  canAskForeground: boolean;
  canAskBackground: boolean;
  servicesEnabled: boolean;
};

export async function getPermissionState(): Promise<PermissionState> {
  const [fg, bg, servicesEnabled] = await Promise.all([
    Location.getForegroundPermissionsAsync(),
    Location.getBackgroundPermissionsAsync().catch(() => ({ status: "denied", canAskAgain: false })),
    Location.hasServicesEnabledAsync().catch(() => false),
  ]);
  const level: PermissionLevel =
    fg.status !== "granted" ? "none" : bg.status === "granted" ? "background" : "foreground";
  return {
    level,
    canAskForeground: fg.status !== "granted" && fg.canAskAgain !== false,
    canAskBackground: bg.status !== "granted" && (bg as { canAskAgain?: boolean }).canAskAgain !== false,
    servicesEnabled: Boolean(servicesEnabled),
  };
}

/** Asks for foreground only. Returns the resulting state. */
export async function requestForeground(): Promise<PermissionState> {
  const res = await Location.requestForegroundPermissionsAsync();
  logger.debug("foreground permission", { status: res.status });
  return getPermissionState();
}

/**
 * Asks for background. iOS requires foreground first; Android shows the
 * "Allow all the time" prompt only after the foreground grant.
 */
export async function requestBackground(): Promise<PermissionState> {
  const current = await getPermissionState();
  if (current.level === "none") {
    const after = await requestForeground();
    if (after.level === "none") return after;
  }
  const res = await Location.requestBackgroundPermissionsAsync();
  logger.debug("background permission", { status: res.status });
  return getPermissionState();
}

/** Deep-links to the OS settings page when the user picked "Don't allow". */
export async function openSettings() {
  if (Platform.OS === "ios") await Linking.openURL("app-settings:");
  else await Linking.openSettings();
}

/** Re-reads permissions when the app returns from the settings page. */
export function onAppForeground(callback: () => void) {
  const sub = AppState.addEventListener("change", (s) => {
    if (s === "active") callback();
  });
  return () => sub.remove();
}

export const PERMISSION_COPY = {
  title: "فعّل الموقع علشان تستلم طلبات",
  foreground:
    "AHO محتاج موقعك أثناء استخدام التطبيق علشان يوزّع عليك أقرب الطلبات ويحسب مسافة التوصيل.",
  background:
    'علشان العميل يشوفك على الخريطة والتطبيق مقفول، اختار "السماح طول الوقت" من إعدادات الموقع.',
  denied:
    "من غير إذن الموقع مش هتقدر تستلم طلبات. افتح الإعدادات وفعّل الموقع لتطبيق AHO كابتن.",
  servicesOff: "خدمة الـ GPS مقفولة من إعدادات الجهاز — شغّلها الأول.",
  battery:
    "التتبع بيشتغل بأقل استهلاك بطارية: بنبعت موقعك كل ٦ ثواني أو كل ٢٥ متر حركة، وبنوقف التتبع تلقائيًا بعد تسليم الطلب.",
} as const;
