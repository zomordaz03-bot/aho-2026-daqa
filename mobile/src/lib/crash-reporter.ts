import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";

// Anonymous crash reporting — no user, account or token data is sent.
const ENDPOINT = "https://aho-2026-daqa.lovable.app/api/public/crash";
let currentScreen: string | undefined;
let sent = 0;

export function setCrashScreen(s: string) {
  currentScreen = s;
}

export function reportCrash(err: unknown, isFatal = false) {
  if (sent++ > 20) return;
  const e = err instanceof Error ? err : new Error(String(err));
  fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      platform: Platform.OS === "ios" ? "ios" : "android",
      appVersion: Constants.expoConfig?.version,
      buildNumber: String(Constants.expoConfig?.android?.versionCode ?? Constants.expoConfig?.ios?.buildNumber ?? ""),
      osVersion: `${Device.osName ?? ""} ${Device.osVersion ?? ""}`.trim(),
      deviceModel: `${Device.manufacturer ?? ""} ${Device.modelName ?? ""}`.trim(),
      message: (e.message || "Unknown error").slice(0, 1000),
      stack: e.stack?.slice(0, 8000),
      screen: currentScreen,
      isFatal,
    }),
  }).catch(() => {});
}

export function installCrashReporter() {
  const g: any = global as any;
  const prev = g.ErrorUtils?.getGlobalHandler?.();
  g.ErrorUtils?.setGlobalHandler?.((error: unknown, isFatal?: boolean) => {
    reportCrash(error, !!isFatal);
    prev?.(error, isFatal);
  });
}
