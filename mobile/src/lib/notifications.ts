import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { KEYS, storage } from "./storage";
import { api } from "./api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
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

export async function notifyLocal(title: string, body: string) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: null,
  });
}
