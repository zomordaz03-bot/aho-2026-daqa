import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ordersRepo } from "./repository";
import { useOrderRealtime, type OrderLiveUpdate } from "./realtime";
import { notifyOrderStage } from "./notifications";
import { arrivalWindow } from "./order-timing";
import { useAuthed } from "./api";
import { ORDER_STATUS_AR } from "./format";
import type { Order, OrderStatus } from "./types";

const ACTIVE: OrderStatus[] = [
  "pending",
  "accepted",
  "preparing",
  "ready",
  "assigned",
  "picked_up",
  "on_the_way",
  "arrived",
];
export const isActiveOrder = (s?: OrderStatus) => !!s && ACTIVE.includes(s);

/** Great-circle distance in metres. */
export function distanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Length of a polyline in metres. */
function routeLength(points: { lat: number; lng: number }[]) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += distanceMeters(points[i - 1]!, points[i]!);
  return total;
}

/**
 * ETA in minutes. Server value wins; otherwise we derive it from the remaining
 * distance (route polyline when present) at ~22 km/h city scooter speed.
 */
export function estimateEta(order?: Partial<Order>): number | null {
  if (typeof order?.etaMinutes === "number" && order.etaMinutes >= 0) {
    return Math.max(1, Math.round(order.etaMinutes));
  }
  const rider = order?.rider;
  const dest = order?.address;
  const rLat = Number(rider?.lat);
  const rLng = Number(rider?.lng);
  if (!rider || !Number.isFinite(rLat) || !Number.isFinite(rLng)) return null;

  let metres: number | null = null;
  if (order?.route && order.route.length > 1) metres = routeLength(order.route);
  else if (dest?.lat && dest?.lng) {
    // Straight line under-reads real streets — pad by 30%.
    metres =
      distanceMeters({ lat: rLat, lng: rLng }, { lat: dest.lat, lng: dest.lng }) * 1.3;
  }
  if (metres == null) return null;
  return Math.max(1, Math.round(metres / (22_000 / 60)));
}

const STAGE_BODY: Partial<Record<OrderStatus, string>> = {
  accepted: "المتجر قبل طلبك وبدأ التحضير.",
  preparing: "طلبك بيتجهّز دلوقتي 👨‍🍳",
  ready: "الطلب جاهز ومستني الكابتن.",
  assigned: "اتعيّن كابتن لطلبك وهو رايح يستلمه 🛵",
  picked_up: "الكابتن استلم طلبك من المتجر.",
  on_the_way: "الكابتن في الطريق ليك 🛵",
  arrived: "الكابتن على وشك الوصول! دقايق وطلبك يبقى بين إيديك 📍",
  delivered: "تم تسليم الطلب — بالهنا والشفا! 🎉",
  cancelled: "للأسف الطلب اتلغى.",
};

/**
 * Fires an OS notification (outside the app) on every status change.
 * `key` keeps one alert per order+status even across remounts.
 */
export function useOrderStageAlerts(
  orderId?: string,
  status?: OrderStatus,
  etaMinutes?: number | null,
) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!orderId || !status) return;
    const key = `${orderId}:${status}`;
    if (last.current === null) {
      last.current = key; // first render = current state, not a change
      return;
    }
    if (last.current === key) return;
    last.current = key;
    const active = !["delivered", "cancelled"].includes(status);
    // Like the big delivery apps: the card title is the arrival window, the body is the stage.
    const title = active && etaMinutes ? `يصل خلال ${arrivalWindow(etaMinutes)}` : `طلب #${orderId.slice(-6)} — ${ORDER_STATUS_AR[status] ?? status}`;
    notifyOrderStage(
      status,
      title,
      STAGE_BODY[status] ?? "في تحديث على طلبك.",
      orderId,
    ).catch(() => {});
  }, [orderId, status, etaMinutes]);
}

/**
 * App-wide watcher: keeps a stream open on the newest active order so the user
 * gets native notifications even when the tracking screen isn't open.
 */
export function useActiveOrderAlerts() {
  const qc = useQueryClient();
  const signedIn = useAuthed();

  const { data } = useQuery({
    queryKey: ["orders", "active-watch"],
    queryFn: () => ordersRepo.list(),
    enabled: signedIn,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    staleTime: 30_000,
  });

  const active = (data ?? []).find((o) => isActiveOrder(o.status));
  const id = active?._id;

  useOrderRealtime(id, (update: OrderLiveUpdate) => {
    if (!id) return;
    qc.setQueryData<Order | undefined>(["order", id, "track"], (prev) =>
      prev ? { ...prev, ...(update as Partial<Order>) } : prev,
    );
    qc.setQueryData<Order[] | undefined>(["orders"], (prev) =>
      prev?.map((o) => (o._id === id ? { ...o, ...(update as Partial<Order>) } : o)),
    );
    if (update.status) {
      qc.setQueryData<Order[] | undefined>(["orders", "active-watch"], (prev) =>
        prev?.map((o) => (o._id === id ? { ...o, status: update.status! } : o)),
      );
    }
  });

  const tracked = qc.getQueryData<Order>(["order", id ?? "", "track"]) ?? active;
  useOrderStageAlerts(id, tracked?.status, estimateEta(tracked));
}
