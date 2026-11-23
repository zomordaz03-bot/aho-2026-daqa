import { useEffect, useRef, useState } from "react";
import { getAccessToken } from "@/lib/api";
import { readOrderStream } from "./stream-reader";

/**
 * Live order updates over SSE (backend contract 2026-09-03):
 * `GET /customer/orders/:id/stream` emits `status_changed`, `rider_location`
 * and `eta_updated` (older `order.updated` / `order.location` / `status` /
 * `rider` / `eta` names stay supported).
 *
 * The stream is proxied same-origin through /api/proxy/* so the browser
 * Fetch sends credentials in Authorization headers, never in URLs.
 */
const EVENT_NAMES = [
  "message",
  "status_changed",
  "rider_location",
  "eta_updated",
  "order.updated",
  "order.location",
  "status",
  "rider",
  "eta",
] as const;

export function useOrderStream(
  orderId: string | undefined,
  onEvent: (payload: unknown) => void,
  enabled = true,
): boolean {
  const [live, setLive] = useState(false);
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    if (!enabled || !orderId) return;
    if (typeof window === "undefined") return;

    const token = getAccessToken();
    if (!token) return;
    const controller = new AbortController();
    void readOrderStream(orderId, token, controller.signal, (payload) => {
      if (!controller.signal.aborted && getAccessToken() === token) handler.current(payload);
    }, () => { if (!controller.signal.aborted) setLive(true); }).catch(() => {}).finally(() => { if (!controller.signal.aborted) setLive(false); });

    return () => {
      setLive(false);
      controller.abort();
    };
  }, [orderId, enabled]);

  return live;
}
