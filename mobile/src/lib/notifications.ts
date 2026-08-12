import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { KEYS, storage } from "./storage";
import { api } from "./api";
import { shouldNotify } from "./notify-prefs";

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
export async function registerForPush(): Promise<string | null> {
  if (!Device.isDevice) return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("orders", {
      name: "الطلبات",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#1D4ED8",
    });
    await Notifications.setNotificationChannelAsync("general", {
      name: "تنبيهات عامة",
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: "#F59E0B",
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== "granted") return null;

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync();
    if (token && storage.getString(KEYS.pushToken) !== token) {
      storage.set(KEYS.pushToken, token);
      await api("/customer/push-token", {
        method: "POST",
        body: JSON.stringify({ token, platform: Platform.OS }),
      }).catch(() => {
        /* backend endpoint optional — token stays cached locally */
      });
    }
    return token ?? null;
  } catch {
    return null;
  }
}

export async function notifyLocal(title: string, body: string, data?: Record<string, unknown>) {
  // `data` is the deep-link contract consumed by routeForPush() on tap.
  await Notifications.scheduleNotificationAsync({
    content: {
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
  });
}
