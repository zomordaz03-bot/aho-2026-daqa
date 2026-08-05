import { useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";

/**
 * Notification payload contract agreed with the backend.
 * `data.type` decides the destination; ids are always strings.
 */
export type PushData = {
  type?: "order" | "order_confirmation" | "wallet" | "transaction" | "promo";
  orderId?: string;
  transactionId?: string;
  url?: string;
};

/** Maps a push payload to an in-app route. Returns null when unroutable. */
export function routeForPush(data: PushData | undefined | null): string | null {
  if (!data) return null;
  if (data.url?.startsWith("/")) return data.url;
  switch (data.type) {
    case "order":
      return data.orderId ? `/order/${data.orderId}` : "/(tabs)/orders";
    case "order_confirmation":
      return data.orderId ? `/order/${data.orderId}?confirmed=1` : "/(tabs)/orders";
    case "wallet":
      return "/(tabs)/wallet";
    case "transaction":
      // Transaction detail lives inside the wallet tab until a dedicated route exists.
      return "/(tabs)/wallet";
    case "promo":
      return "/(tabs)/home";
    default:
      return null;
  }
}

/**
 * Wires notification taps to navigation, covering both cases:
 *  - app opened *by* the notification (cold start)
 *  - notification tapped while the app is running
 */
export function useNotificationDeepLinks() {
  const router = useRouter();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const go = (response: Notifications.NotificationResponse | null) => {
      if (!response || cancelled) return;
      const id = response.notification.request.identifier;
      if (handled.current === id) return;
      const path = routeForPush(
        response.notification.request.content.data as PushData | undefined,
      );
      if (!path) return;
      handled.current = id;
      router.push(path as never);
    };

    Notifications.getLastNotificationResponseAsync().then(go).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(go);

    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [router]);
}
