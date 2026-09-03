import { useEffect, useRef, useState } from "react";
import { getAccessToken } from "@/lib/api";

/**
 * Live order updates over SSE (backend contract 2026-09-03):
 * `GET /customer/orders/:id/stream` emits `status_changed`, `rider_location`
 * and `eta_updated` (older `order.updated` / `order.location` / `status` /
 * `rider` / `eta` names stay supported).
 *
 * The stream is proxied same-origin through /api/proxy/* so the browser
 * EventSource can authenticate with the `?token=` query param.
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
    if (typeof window === "undefined" || typeof EventSource === "undefined") return;

    const token = getAccessToken();
    const url = `/api/proxy/customer/orders/${encodeURIComponent(orderId)}/stream${
      token ? `?token=${encodeURIComponent(token)}` : ""
    }`;

    let es: EventSource;
    try {
      es = new EventSource(url, { withCredentials: true });
    } catch {
      return;
    }

    const onMessage = (e: MessageEvent) => {
      setLive(true);
      try {
        handler.current(JSON.parse(e.data));
      } catch {
        handler.current({ raw: e.data });
      }
    };

    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    for (const name of EVENT_NAMES) es.addEventListener(name, onMessage as EventListener);

    return () => {
      setLive(false);
      es.close();
    };
  }, [orderId, enabled]);

  return live;
}
