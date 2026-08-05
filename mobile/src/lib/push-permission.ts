import { useCallback, useEffect, useState } from "react";
import { AppState, Linking, Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { storage } from "./storage";
import { registerForPush } from "./notifications";

export type PushPermission = "granted" | "denied" | "blocked" | "undetermined";

const ASKED_KEY = "push.asked";

/** Maps the OS permission object to a state the UI can explain to the user. */
function toState(p: Notifications.NotificationPermissionsStatus): PushPermission {
  if (p.status === "granted") return "granted";
  if (p.status === "undetermined") return "undetermined";
  // iOS never re-prompts once denied; Android blocks after canAskAgain turns false.
  return p.canAskAgain ? "denied" : "blocked";
}

export async function getPushPermission(): Promise<PushPermission> {
  try {
    return toState(await Notifications.getPermissionsAsync());
  } catch {
    return "undetermined";
  }
}

/**
 * Asks for push permission (once per install unless `force`), registers the
 * token on success and reports the resulting state so the UI can guide the
 * user to the system settings when the OS refuses to prompt again.
 */
export async function requestPushPermission(force = false): Promise<PushPermission> {
  const current = await getPushPermission();
  if (current === "granted") {
    await registerForPush().catch(() => {});
    return "granted";
  }
  if (current === "blocked") return "blocked";
  if (current === "denied" && !force) return "denied";
  if (!force && storage.getBoolean(ASKED_KEY) && current !== "undetermined") return current;

  storage.set(ASKED_KEY, true);
  try {
    const next = toState(
      await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: true, allowSound: true },
      }),
    );
    if (next === "granted") await registerForPush().catch(() => {});
    return next;
  } catch {
    return "denied";
  }
}

export function hasAskedForPush() {
  return storage.getBoolean(ASKED_KEY) === true;
}

export function openSystemNotificationSettings() {
  Linking.openSettings().catch(() => {});
}

/** Live permission state that refreshes when the user returns from settings. */
export function usePushPermission() {
  const [status, setStatus] = useState<PushPermission | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => {
    getPushPermission().then(setStatus);
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const request = useCallback(async () => {
    setBusy(true);
    const next = await requestPushPermission(true);
    setBusy(false);
    setStatus(next);
    return next;
  }, []);

  return { status, busy, request, refresh, openSettings: openSystemNotificationSettings };
}

/** Platform-specific manual steps shown when the OS won't prompt again. */
export function manualSteps(language: "ar" | "en") {
  if (Platform.OS === "ios") {
    return language === "ar"
      ? [
          "افتح «الإعدادات» في الآيفون.",
          "انزل لتحت واختار تطبيق AHO.",
          "اضغط على «الإشعارات».",
          "فعّل «السماح بالإشعارات» وخلي التنبيهات والصوت والشارة شغالين.",
          "ارجع للتطبيق — هيتفعّل تلقائي.",
        ]
      : [
          "Open the iPhone Settings app.",
          "Scroll down and tap AHO.",
          "Tap Notifications.",
          "Turn on Allow Notifications with alerts, sounds and badges.",
          "Return to AHO — it activates automatically.",
        ];
  }
  return language === "ar"
    ? [
        "افتح «الإعدادات» في الموبايل.",
        "اختار «التطبيقات» ثم AHO.",
        "اضغط على «الإشعارات».",
        "فعّل الإشعارات وخلي قناة «الطلبات» شغالة.",
        "ارجع للتطبيق — هيتفعّل تلقائي.",
      ]
    : [
        "Open your phone Settings.",
        "Go to Apps, then AHO.",
        "Tap Notifications.",
        "Enable notifications and keep the Orders channel on.",
        "Return to AHO — it activates automatically.",
      ];
}
