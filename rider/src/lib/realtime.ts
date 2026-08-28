import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { API_URL, auth } from "./api";
import { createLogger } from "./logger";
import type { RiderOrder, RiderOrderStatus } from "./types";

/**
 * Rider realtime channel.
 *
 * The backend pushes two families of events to a courier:
 *  - `order.offered` / `order.cancelled` → dispatch pool changes
 *  - `order.updated`                     → status changed elsewhere
 *
 * Transport: WebSocket first, SSE fallback, polling as a last resort — same
 * flip logic as the customer app so both clients behave identically.
 */

export type RealtimeState = "connecting" | "live" | "offline";
export type RealtimeTransport = "ws" | "sse" | "none";

export type RiderEvent =
  | { type: "order.offered"; order: RiderOrder }
  | { type: "order.updated"; orderId: string; status: RiderOrderStatus; order?: Partial<RiderOrder> }
  | { type: "order.cancelled"; orderId: string };

const logger = createLogger("realtime");

function withToken(url: string) {
  const token = auth.get()?.accessToken;
  return token ? `${url}${url.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}` : url;
}

export function normalizeRiderEvent(raw: unknown): RiderEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const envelope = raw as Record<string, unknown>;
  const type = String(envelope["type"] ?? envelope["event"] ?? "");
  const body = (envelope["data"] ?? envelope["order"] ?? envelope["payload"] ?? {}) as Record<
    string,
    unknown
  >;
  const orderId = String(body["_id"] ?? body["orderId"] ?? envelope["orderId"] ?? "");

  if (type.includes("offer")) {
    return body && orderId ? { type: "order.offered", order: body as unknown as RiderOrder } : null;
  }
  if (type.includes("cancel")) {
    return orderId ? { type: "order.cancelled", orderId } : null;
  }
  if (type.includes("update") || body["status"]) {
    if (!orderId) return null;
    return {
      type: "order.updated",
      orderId,
      status: String(body["status"] ?? "assigned") as RiderOrderStatus,
      order: body as Partial<RiderOrder>,
    };
  }
  return null;
}

type Handler = (event: RiderEvent) => void;

/**
 * Subscribes to the rider stream while the app is foregrounded.
 * Returns the connection state so screens can show a "live" badge.
 */
export function useRiderRealtime(onEvent: Handler, enabled = true) {
  const [state, setState] = useState<RealtimeState>("connecting");
  const [transport, setTransport] = useState<RealtimeTransport>("none");
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    if (!enabled || !auth.isAuthenticated) {
      setState("offline");
      setTransport("none");
      return;
    }

    let closed = false;
    let ws: WebSocket | null = null;
    let es: { close: () => void } | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const dispatch = (raw: unknown) => {
      const event = normalizeRiderEvent(raw);
      if (event) handler.current(event);
    };

    const scheduleReconnect = (start: () => void) => {
      if (closed) return;
      attempt += 1;
      const delay = Math.min(30_000, 1_000 * 2 ** Math.min(attempt, 5));
      retry = setTimeout(start, delay);
    };

    const startSse = () => {
      if (closed) return;
      setTransport("sse");
      const url = withToken(`${API_URL.replace(/\/api$/, "")}/api/rider/stream`);
      // EventSource polyfill (react-native-sse) is registered in app bootstrap.
      const ES = (globalThis as { EventSource?: new (u: string) => EventSource }).EventSource;
      if (!ES) {
        setState("offline");
        return;
      }
      const source = new ES(url);
      es = source;
      source.onopen = () => {
        attempt = 0;
        setState("live");
      };
      source.onmessage = (event: MessageEvent) => {
        try {
          dispatch(JSON.parse(String(event.data)));
        } catch {
          /* heartbeat / non-JSON frame */
        }
      };
      source.onerror = () => {
        source.close();
        setState("connecting");
        scheduleReconnect(startSse);
      };
    };

    const startWs = () => {
      if (closed) return;
      setTransport("ws");
      const url = withToken(`${API_URL.replace(/^http/, "ws").replace(/\/api$/, "")}/ws/rider`);
      try {
        ws = new WebSocket(url);
      } catch {
        startSse();
        return;
      }
      ws.onopen = () => {
        attempt = 0;
        setState("live");
      };
      ws.onmessage = (event) => {
        try {
          dispatch(JSON.parse(String(event.data)));
        } catch {
          /* ignore */
        }
      };
      ws.onerror = () => logger.debug("ws error — will fall back to SSE");
      ws.onclose = () => {
        ws = null;
        setState("connecting");
        // First failure flips transport; later ones just back off on SSE.
        scheduleReconnect(attempt === 0 ? startSse : startSse);
      };
    };

    startWs();

    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active") return;
      if (state !== "live" && !retry) startWs();
    });

    return () => {
      closed = true;
      sub.remove();
      if (retry) clearTimeout(retry);
      ws?.close();
      es?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  return { state, transport };
}
