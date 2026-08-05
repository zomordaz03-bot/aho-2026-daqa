import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { API_URL, auth } from "./api";
import type { Order } from "./types";

export type RealtimeState = "connecting" | "live" | "offline";

function wsUrl(path: string) {
  const base = API_URL.replace(/^http/, "ws");
  const token = auth.get()?.accessToken;
  return `${base}${path}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
}

/**
 * Live order updates over WebSocket with an automatic polling fallback.
 *
 * The backend endpoint is optional: if the socket never opens (or drops and
 * cannot be re-established) the hook reports `offline`, and the caller keeps
 * its React Query `refetchInterval` running. While the socket is `live`,
 * polling is switched off and every pushed payload updates the cache directly.
 */
export function useOrderRealtime(
  orderId: string | undefined,
  onUpdate: (order: Partial<Order> & { status?: Order["status"] }) => void,
) {
  const [state, setState] = useState<RealtimeState>("connecting");
  const handler = useRef(onUpdate);
  handler.current = onUpdate;

  useEffect(() => {
    if (!orderId) return;
    let socket: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;
    let closed = false;

    const connect = () => {
      if (closed) return;
      setState((s) => (s === "live" ? s : "connecting"));
      try {
        socket = new WebSocket(wsUrl(`/customer/orders/${orderId}/stream`));
      } catch {
        setState("offline");
        return;
      }

      socket.onopen = () => {
        attempts = 0;
        setState("live");
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(String(event.data));
          const order = payload?.data ?? payload?.order ?? payload;
          if (order && (order.status || order._id)) handler.current(order);
        } catch {
          /* ignore malformed frames — polling fallback still covers us */
        }
      };

      const drop = () => {
        if (closed) return;
        socket = null;
        attempts += 1;
        // Give up after a few tries and let polling take over for good.
        if (attempts > 3) {
          setState("offline");
          return;
        }
        setState("offline");
        retry = setTimeout(connect, Math.min(15_000, 2_000 * attempts));
      };

      socket.onerror = drop;
      socket.onclose = drop;
    };

    connect();

    // Reconnect promptly when the user comes back to the app.
    const appSub = AppState.addEventListener("change", (s) => {
      if (s === "active" && !socket && !closed) {
        attempts = 0;
        connect();
      }
    });

    return () => {
      closed = true;
      appSub.remove();
      if (retry) clearTimeout(retry);
      socket?.close();
      socket = null;
    };
  }, [orderId]);

  return state;
}
