import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import * as Notifications from "expo-notifications";
import * as Linking from "expo-linking";
import { useRootNavigationState, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { storage } from "./storage";
import { auth } from "./api";
import { applyDirection } from "./prefs";
import { notificationsApi } from "./notifications-api";
import { logger } from "./logger";

/**
 * Notification payload contract agreed with the backend.
 * `data.type` decides the destination; ids are always strings.
 */
export type PushData = {
  type?:
    | "order"
    | "order_confirmation"
    | "order_status"
    | "wallet"
    | "transaction"
    | "promo"
    | "offer"
    | "coupon"
    | "store"
    | "product"
    | "review"
    | "referral"
    | "support"
    | "system"
    | "notification";
  orderId?: string;
  transactionId?: string;
  storeId?: string;
  productId?: string;
  notificationId?: string;
  url?: string;
};

const PENDING_KEY = "push.pendingRoute";
const PENDING_NOTIFICATION_KEY = "push.pendingNotificationId";

/** Routes that require a session — deep link is held until the user logs in. */
const PROTECTED = [
  "/order/",
  "/(tabs)/orders",
  "/(tabs)/wallet",
  "/notifications",
  "/notification-settings",
  "/favorites",
  "/coupons",
  "/referral",
  "/review/",
  "/addresses",
  "/checkout",
  "/receipt/",
  "/(tabs)/profile",
];

export function isProtectedRoute(path: string) {
  return PROTECTED.some((p) => path === p || path.startsWith(p));
}

/** Maps a push payload to an in-app route. Returns null when unroutable. */
export function routeForPush(data: PushData | undefined | null): string | null {
  if (!data) return null;
  if (typeof data.url === "string" && data.url.startsWith("/")) return data.url;
  if (typeof data.url === "string" && data.url.includes("://")) {
    const parsed = parseUrlToRoute(data.url);
    if (parsed) return parsed;
  }
  switch (data.type) {
    case "order":
    case "order_status":
      return data.orderId ? `/order/${data.orderId}` : "/(tabs)/orders";
    case "order_confirmation":
      return data.orderId ? `/order/${data.orderId}?confirmed=1` : "/(tabs)/orders";
    case "wallet":
    case "transaction":
      return "/(tabs)/wallet";
    case "coupon":
      return "/coupons";
    case "referral":
      return "/referral";
    case "review":
      return data.orderId ? `/review/${data.orderId}` : "/(tabs)/orders";
    case "support":
      return "/contact";
    case "store":
      return data.storeId ? `/store/${data.storeId}` : "/(tabs)/home";
    case "product":
      return data.productId
        ? `/product/${data.productId}${data.storeId ? `?storeId=${data.storeId}` : ""}`
        : "/(tabs)/home";
    case "promo":
    case "offer":
      if (data.storeId) return `/store/${data.storeId}`;
      return "/(tabs)/home";
    // Generic/system messages have no specific destination → the inbox.
    case "system":
    case "notification":
      return "/notifications";
    default:
      if (data.orderId) return `/order/${data.orderId}`;
      if (data.storeId) return `/store/${data.storeId}`;
      // Anything else still deserves a landing spot: the notifications screen.
      return "/notifications";
  }
}

/** `aho://order/123?x=1` or `https://aho.app/order/123` → `/order/123?x=1`. */
export function parseUrlToRoute(url: string): string | null {
  try {
    const { path, queryParams } = Linking.parse(url);
    if (!path) return null;
    const entries = Object.entries(queryParams ?? {}).map(([k, v]) => [k, String(v)]);
    const query = new URLSearchParams(entries as [string, string][]).toString();
    return `/${path.replace(/^\//, "")}${query ? `?${query}` : ""}`;
  } catch {
    return null;
  }
}

/** Stores a route that arrived before navigation was mounted (cold start). */
export function queuePushRoute(path: string, notificationId?: string) {
  storage.set(PENDING_KEY, path);
  if (notificationId) storage.set(PENDING_NOTIFICATION_KEY, notificationId);
}

export function takePushRoute(): { path: string; notificationId?: string } | null {
  const path = storage.getString(PENDING_KEY) ?? null;
  if (!path) return null;
  const notificationId = storage.getString(PENDING_NOTIFICATION_KEY) ?? undefined;
  storage.delete(PENDING_KEY);
  storage.delete(PENDING_NOTIFICATION_KEY);
  return { path, notificationId };
}

export function peekPushRoute(): string | null {
  return storage.getString(PENDING_KEY) ?? null;
}

/**
 * Wires notification taps to navigation for every launch state:
 *  - app killed and opened *by* the notification (cold start)
 *  - app in background/foreground when the notification is tapped
 * Routes that arrive before the navigator mounts are queued in MMKV and
 * replayed as soon as the root navigation state is ready. Protected targets
 * are parked behind the login screen and resumed after a successful sign-in.
 */
export function useNotificationDeepLinks() {
  const router = useRouter();
  const qc = useQueryClient();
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
      const data = response.notification.request.content.data as PushData | undefined;
      const path = routeForPush(data);
      if (!path) return;
      handled.current.add(id);
      queuePushRoute(path, data?.notificationId);
    };

    // Cold start: the notification that launched the app.
    Notifications.getLastNotificationResponseAsync()
      .then(collect)
      .catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(collect);

    // Universal / deep links (aho://order/123, https://…/order/123).
    const fromUrl = (url: string | null) => {
      if (!url) return;
      const path = parseUrlToRoute(url);
      if (path) queuePushRoute(path);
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

  // Drain the queue once navigation is ready (and again on resume/login).
  useEffect(() => {
    if (!navReady) return;

    const drain = () => {
      const pending = peekPushRoute();
      if (!pending) return;

      // Unauthenticated + protected target → keep it queued, park at login.
      if (isProtectedRoute(pending) && !auth.isAuthenticated) {
        router.push({ pathname: "/(auth)/login", params: { redirect: pending } } as never);
        return;
      }

      const taken = takePushRoute();
      if (!taken) return;

      // The layout direction must match the saved language *before* the
      // target screen mounts, otherwise a cold-start deep link renders LTR.
      applyDirection();

      // Preserve navigation state: a cold start has no history, so seed the
      // tabs root first — the back gesture then lands inside the app, not out.
      const isTabRoute = taken.path.startsWith("/(tabs)");
      if (!router.canGoBack() && !isTabRoute) {
        router.replace("/(tabs)/home");
      }
      if (isTabRoute) router.replace(taken.path as never);
      else router.push(taken.path as never);

      if (taken.notificationId) {
        notificationsApi
          .markRead(taken.notificationId)
          .then(() => qc.invalidateQueries({ queryKey: ["notifications"] }))
          .catch((e) => logger.warn("deep-link.markRead failed", e));
      }
    };

    drain();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setTimeout(drain, 120);
    });
    const unsubAuth = auth.subscribe?.(() => setTimeout(drain, 60));
    return () => {
      sub.remove();
      unsubAuth?.();
    };
  }, [navReady, router, qc]);
}
