import { getDeviceId } from "./device-id";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { KEYS, storage, accountGeneration } from "./storage";
import { api, auth } from "./api";
import { shouldNotify } from "./notify-prefs";
import { BRAND, ACCENT } from "./brand-colors";

Notifications.setNotificationHandler({
  // Order pushes carry `{ type: "order", status }` — stages the user muted are
  // delivered silently (still listed in the in-app inbox, no alert/sound).
  handleNotification: async (notification) => {
    const data = notification.request.content.data as
      | { type?: string; status?: string }
      | undefined;
    const muted = data?.type === "order" && !shouldNotify(data?.status);
    return {
      shouldShowAlert: !muted,
      shouldPlaySound: !muted,
      shouldSetBadge: true,
    };
  },
});

/**
 * Requests OS push permission, registers the Expo push token and hands it to
 * the backend so order/wallet events can reach the device natively.
 */
function deviceId() {
  return getDeviceId();
}

export async function registerForPush(requestPermission = true): Promise<string | null> {
  if (!Device.isDevice || !auth.isAuthenticated) return null;
  const generation = accountGeneration();

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("orders", {
      name: "الطلبات",
      // Order updates (rider arrived, order ready) must ring and vibrate even with the screen off.
      importance: Notifications.AndroidImportance.MAX,
      sound: "default",
      enableVibrate: true,
      vibrationPattern: [0, 400, 200, 400, 200, 400],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      lightColor: BRAND,
    });
    await Notifications.setNotificationChannelAsync("general", {
      name: "تنبيهات عامة",
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: ACCENT,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    if (!requestPermission) return null;
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== "granted") return null;

  try {
    // Direct FCM: native device token (Android = FCM registration token), no Expo relay.
    const { data } = await Notifications.getDevicePushTokenAsync();
    const token = typeof data === "string" ? data : null;
    if (generation !== accountGeneration()) return null;
    if (token && storage.getString(KEYS.pushToken) !== token) {
      await api("/customer/devices", {
        method: "POST",
        // عقد 2026-09-03: pushToken + deviceId ثابت (token لسه مدعوم كـ alias)
        body: JSON.stringify({
          pushToken: token,
          token,
          provider: Platform.OS === "ios" ? "apns" : "fcm",
          platform: Platform.OS === "ios" ? "ios" : "android",
          deviceId: deviceId(),
          locale: "ar",
        }),
      });
      if (generation === accountGeneration()) storage.set(KEYS.pushToken, token);
    }
    return token ?? null;
  } catch {
    return null;
  }
}

export async function notifyLocal(title: string, body: string, data?: Record<string, unknown>, options?: { identifier?: string; sticky?: boolean }) {
  // `data` is the deep-link contract consumed by routeForPush() on tap.
  await Notifications.scheduleNotificationAsync({
    // Same identifier = the previous card is replaced, not stacked (one live card per order).
    ...(options?.identifier ? { identifier: options.identifier } : null),
    content: {
      ...(options?.sticky != null ? { sticky: options.sticky } : null),
      title,
      body,
      sound: true,
      data: data ?? {},
      ...(Platform.OS === "android"
        ? { channelId: data?.["type"] === "order" ? "orders" : "general" }
        : null),
    },
    trigger: null,
  });
}

/** Local order-stage alert that honours the per-stage preferences. */
export async function notifyOrderStage(
  status: string,
  title: string,
  body: string,
  orderId?: string,
) {
  if (!shouldNotify(status)) return;
  await notifyLocal(title, body, {
    type: "order",
    status,
    orderId,
    ...(orderId ? { url: `/order/${orderId}` } : null),
  }, orderId ? { identifier: `order-${orderId}`, sticky: false } : undefined);
}
