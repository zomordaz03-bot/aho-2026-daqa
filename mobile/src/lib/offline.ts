import { useEffect, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { focusManager, onlineManager, type QueryClient } from "@tanstack/react-query";
import { getJSON, setJSON, storage } from "./storage";
import type { Order } from "./types";

/**
 * Offline layer for order tracking.
 *
 * - The last known state of every tracked order is mirrored into MMKV, so the
 *   tracking screen keeps rendering the real pipeline with no connection.
 * - React Query's `onlineManager` is wired to NetInfo, which pauses fetching
 *   while offline and automatically resumes (and refetches) on reconnect.
 */

const CACHE_PREFIX = "order.cache.";

export type CachedOrder = { order: Order; savedAt: number };

export function cacheOrder(order: Order) {
  if (!order?._id) return;
  setJSON(`${CACHE_PREFIX}${order._id}`, { order, savedAt: Date.now() } satisfies CachedOrder);
}

export function getCachedOrder(id: string): CachedOrder | null {
  return getJSON<CachedOrder>(`${CACHE_PREFIX}${id}`);
}

/** Drops snapshots older than a week so MMKV never grows unbounded. */
export function pruneOrderCache(maxAgeMs = 7 * 24 * 60 * 60_000) {
  const now = Date.now();
  for (const key of storage.getAllKeys()) {
    if (!key.startsWith(CACHE_PREFIX)) continue;
    const entry = getJSON<CachedOrder>(key);
    if (!entry || now - entry.savedAt > maxAgeMs) storage.delete(key);
  }
}

/** Connects NetInfo to React Query. Call once from the root layout. */
export function startNetworkSync(client: QueryClient) {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setOnline(online);
      // Coming back online: pull fresh order/wallet data immediately.
      if (online) {
        client.invalidateQueries({ queryKey: ["order"] });
        client.invalidateQueries({ queryKey: ["orders"] });
      }
    }),
  );
  pruneOrderCache();
}

/**
 * React Query has no window focus events on native, so background/foreground
 * is wired manually. Without it queries keep refetching while the app is in
 * the background, wasting battery and API calls.
 */
export function startAppStateSync() {
  const onChange = (status: AppStateStatus) => focusManager.setFocused(status === "active");
  focusManager.setFocused(AppState.currentState === "active");
  const sub = AppState.addEventListener("change", onChange);
  return () => sub.remove();
}

export type NetworkState = { online: boolean; wasOffline: boolean };

/**
 * Live connectivity for the UI. `wasOffline` stays true for a few seconds
 * after reconnecting so screens can show a "syncing again" indicator.
 */
export function useNetwork(): NetworkState {
  const [online, setOnline] = useState(() => onlineManager.isOnline());
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = onlineManager.subscribe((next) => {
      setOnline(next);
      if (!next) {
        setWasOffline(true);
        if (timer) clearTimeout(timer);
      } else if (timer === null) {
        timer = setTimeout(() => {
          setWasOffline(false);
          timer = null;
        }, 4_000);
      }
    });
    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, []);

  return { online, wasOffline };
}

/** Relative "last updated" label in Egyptian Arabic. */
export function savedAgo(savedAt: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - savedAt) / 60_000));
  if (minutes < 1) return "من ثواني";
  if (minutes < 60) return `من ${minutes} دقيقة`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `من ${hours} ساعة`;
  return `من ${Math.round(hours / 24)} يوم`;
}
