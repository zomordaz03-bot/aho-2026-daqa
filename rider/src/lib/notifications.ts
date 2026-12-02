import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { devicesRepo } from "./repository";
import { KEYS, remove, storage } from "./storage";
import { createLogger } from "./logger";

/**
 * Push registration + deep-link mapping for the rider app.
 * A new-offer push must open the offer sheet even from a cold start.
 */

const logger = createLogger("push");

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPush(projectId?: string) {
  if (!Device.isDevice) return null;

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("orders", {
      name: "طلبات جديدة",
      importance: Notifications.AndroidImportance.MAX,
      // Long distinctive pattern so a new order is noticed in a pocket or with the screen off.
      vibrationPattern: [0, 600, 250, 600, 250, 600],
      enableVibrate: true,
      sound: "default",
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }

  const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined))
    .data;
  storage.set(KEYS.pushToken, token);
  try {
    await devicesRepo.register(token, Platform.OS === "ios" ? "ios" : "android");
    logger.debug("device registered");
  } catch (error) {
    // 404 = backend has not shipped /rider/devices yet; retry on next launch.
    logger.warn("device registration failed", error);
  }
  return token;
}

/** Maps a push payload to an in-app route. */
export function routeForPush(data: Record<string, unknown> | undefined): string | null {
  if (!data) return null;
  const type = String(data["type"] ?? "");
  const orderId = data["orderId"] ? String(data["orderId"]) : null;
  if (type.includes("offer")) return orderId ? `/offer/${orderId}` : "/(tabs)/home";
  if (orderId) return `/order/${orderId}`;
  if (type.includes("payout")) return "/(tabs)/earnings";
  return null;
}

/** Last Expo push token registered on this device (used on logout). */
export function getCachedPushToken(): string | null {
  return storage.getString(KEYS.pushToken) ?? null;
}

export function clearCachedPushToken() {
  remove(KEYS.pushToken);
}
