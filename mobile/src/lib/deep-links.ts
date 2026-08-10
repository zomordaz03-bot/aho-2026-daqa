import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import * as Notifications from "expo-notifications";
import * as Linking from "expo-linking";
import { useRootNavigationState, useRouter } from "expo-router";
import { storage } from "./storage";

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

const PENDING_KEY = "push.pendingRoute";

/** Maps a push payload to an in-app route. Returns null when unroutable. */
export function routeForPush(data: PushData | undefined | null): string | null {
  if (!data) return null;
  if (typeof data.url === "string" && data.url.startsWith("/")) return data.url;
  switch (data.type) {
    case "order":
      return data.orderId ? `/order/${data.orderId}` : "/(tabs)/orders";
    case "order_confirmation":
      return data.orderId ? `/order/${data.orderId}?confirmed=1` : "/(tabs)/orders";
    case "wallet":
      return "/(tabs)/wallet";
    case "transaction":
      return "/(tabs)/wallet";
    case "promo":
      return "/(tabs)/home";
    default:
      // A bare orderId still routes — backends sometimes omit `type`.
      return data.orderId ? `/order/${data.orderId}` : null;
  }
}

/** Stores a route that arrived before navigation was mounted (cold start). */
export function queuePushRoute(path: string) {
  storage.set(PENDING_KEY, path);
}

export function takePushRoute(): string | null {
  const path = storage.getString(PENDING_KEY) ?? null;
  if (path) storage.delete(PENDING_KEY);
  return path;
}

/**
 * Wires notification taps to navigation for every launch state:
 *  - app killed and opened *by* the notification (cold start)
 *  - app in background/foreground when the notification is tapped
 * Routes that arrive before the navigator mounts are queued in MMKV and
 * replayed as soon as the root navigation state is ready.
 */
export function useNotificationDeepLinks() {
  const router = useRouter();
  const navState = useRootNavigationState();
  const navReady = Boolean(navState?.key);
  const handled = useRef<Set<string>>(new Set());

  // Collect taps at any time — even before the navigator exists.
  useEffect(() => {
    let cancelled = false;

    const collect = (response: Notifications.NotificationResponse | null) => {
      if (!response || cancelled) return;
      const id = response.notification.request.identifier;
      if (handled.current.has(id)) return;
      const path = routeForPush(response.notification.request.content.data as PushData | undefined);
      if (!path) return;
      handled.current.add(id);
      queuePushRoute(path);
    };

    // Cold start: the notification that launched the app.
    Notifications.getLastNotificationResponseAsync()
      .then(collect)
      .catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(collect);

    // Universal / deep links (aho://order/123, https://…/order/123).
    const fromUrl = (url: string | null) => {
      if (!url) return;
      const { path, queryParams } = Linking.parse(url);
      if (!path) return;
      const query = new URLSearchParams(
        Object.entries(queryParams ?? {}).map(([k, v]) => [k, String(v)]),
      ).toString();
      queuePushRoute(`/${path.replace(/^\//, "")}${query ? `?${query}` : ""}`);
    };
    Linking.getInitialURL()
      .then(fromUrl)
      .catch(() => {});
    const linkSub = Linking.addEventListener("url", (e) => fromUrl(e.url));

    return () => {
      cancelled = true;
      sub.remove();
      linkSub.remove();
    };
  }, []);

  // Drain the queue once navigation is ready (and again on resume).
  useEffect(() => {
    if (!navReady) return;
    const drain = () => {
      const path = takePushRoute();
      if (path) router.push(path as never);
    };
    drain();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setTimeout(drain, 120);
    });
    return () => sub.remove();
  }, [navReady, router]);
}
