import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { API_URL, auth } from "./api";
import { createLogger } from "./logger";
import type { Order, OrderStatus } from "./types";

export type RealtimeState = "connecting" | "live" | "offline";
export type RealtimeTransport = "ws" | "sse" | "none";

export interface OrderLiveUpdate {
  _id?: string;
  status?: OrderStatus;
  etaMinutes?: number;
  rider?: Order["rider"];
  route?: Order["route"];
  [key: string]: unknown;
}

const logger = createLogger("realtime");

function withToken(url: string) {
  const token = auth.get()?.accessToken;
  return token ? `${url}${url.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}` : url;
}

/** Normalises the many shapes a backend may push into a partial order patch. */
export function normalizeLivePayload(raw: unknown): OrderLiveUpdate | null {
  if (!raw || typeof raw !== "object") return null;
  const envelope = raw as Record<string, unknown>;
  const body = (envelope["data"] ?? envelope["order"] ?? envelope["payload"] ?? envelope) as Record<
    string,
    unknown
  >;
  if (!body || typeof body !== "object") return null;

  const update: OrderLiveUpdate = {};
  if (typeof body["_id"] === "string") update._id = body["_id"];
  if (typeof body["status"] === "string") update.status = body["status"] as OrderStatus;

  const eta = body["etaMinutes"] ?? body["eta"] ?? envelope["etaMinutes"];
  if (typeof eta === "number" && Number.isFinite(eta)) update.etaMinutes = Math.max(0, eta);

  // Rider location can arrive as `rider`, `courier`, or a flat `location`.
  const riderRaw = (body["rider"] ?? body["courier"] ?? body["driver"]) as
    | Record<string, unknown>
    | undefined;
  const locRaw = (body["location"] ?? riderRaw?.["location"] ?? riderRaw?.["coords"]) as
    | Record<string, unknown>
    | undefined;
  // حدث rider_location بيجي مسطّح: { lat, lng, heading, etaMinutes }
  const lat = Number(
    riderRaw?.["lat"] ??
      riderRaw?.["latitude"] ??
      locRaw?.["lat"] ??
      locRaw?.["latitude"] ??
      body["lat"] ??
      body["latitude"],
  );
  const lng = Number(
    riderRaw?.["lng"] ??
      riderRaw?.["lon"] ??
      riderRaw?.["longitude"] ??
      locRaw?.["lng"] ??
      locRaw?.["longitude"] ??
      body["lng"] ??
      body["longitude"],
  );
  const heading = Number(riderRaw?.["heading"] ?? body["heading"]);
  if (riderRaw || Number.isFinite(lat)) {
    update.rider = {
      ...(typeof riderRaw?.["name"] === "string" ? { name: riderRaw["name"] as string } : {}),
      ...(typeof riderRaw?.["phone"] === "string" ? { phone: riderRaw["phone"] as string } : {}),
      ...(Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : {}),
      ...(Number.isFinite(heading) ? { heading } : {}),
    };
    if (!Object.keys(update.rider).length) delete update.rider;
  }

  // Route polyline: [[lat,lng], ...] or [{lat,lng}, ...]
  const routeRaw = body["route"] ?? body["path"] ?? body["polyline"];
  if (Array.isArray(routeRaw)) {
    const points = routeRaw
      .map((p) => {
        if (Array.isArray(p) && p.length >= 2) return { lat: Number(p[0]), lng: Number(p[1]) };
        if (p && typeof p === "object") {
          const o = p as Record<string, unknown>;
          return {
            lat: Number(o["lat"] ?? o["latitude"]),
            lng: Number(o["lng"] ?? o["longitude"]),
          };
        }
        return null;
      })
      .filter(
        (p): p is { lat: number; lng: number } =>
          !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng),
      );
    if (points.length > 1) update.route = points;
  }

  return Object.keys(update).length ? update : null;
}

/** Minimal SSE reader built on XHR streaming (React Native has no EventSource). */
function openSSE(
  url: string,
  handlers: { onOpen: () => void; onMessage: (data: string) => void; onClose: () => void },
): () => void {
  const xhr = new XMLHttpRequest();
  let offset = 0;
  let buffer = "";
  let done = false;

  const finish = () => {
    if (done) return;
    done = true;
    handlers.onClose();
  };

  const flush = () => {
    const text = xhr.responseText ?? "";
    if (text.length <= offset) return;
    buffer += text.slice(offset);
    offset = text.length;
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      const data = frame
        .split(/\r?\n/)
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
        .join("\n");
      if (data && data !== "[DONE]") handlers.onMessage(data);
    }
  };

  xhr.open("GET", url, true);
  xhr.setRequestHeader("Accept", "text/event-stream");
  xhr.setRequestHeader("Cache-Control", "no-cache");
  const token = auth.get()?.accessToken;
  if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

  xhr.onreadystatechange = () => {
    if (xhr.readyState === 2) {
      const type = xhr.getResponseHeader?.("content-type") ?? "";
      if (xhr.status === 200 && type.includes("text/event-stream")) handlers.onOpen();
      else {
        xhr.abort();
        finish();
      }
    }
    if (xhr.readyState === 3) flush();
    if (xhr.readyState === 4) {
      flush();
      finish();
    }
  };
  xhr.onerror = finish;
  xhr.ontimeout = finish;

  try {
    xhr.send();
  } catch {
    finish();
  }

  return () => {
    done = true;
    try {
      xhr.abort();
    } catch {
      /* already closed */
    }
  };
}

/**
 * Live order updates: WebSocket first, Server-Sent Events second, polling last.
 *
 * The hook reports `live` only while a stream is actually connected — the
 * caller keeps its React Query `refetchInterval` running whenever the state is
 * `offline`, so tracking never breaks if the backend lacks a stream endpoint.
 */
export function useOrderRealtime(
  orderId: string | undefined,
  onUpdate: (update: OrderLiveUpdate) => void,
): { state: RealtimeState; transport: RealtimeTransport } {
  const [state, setState] = useState<RealtimeState>("connecting");
  const [transport, setTransport] = useState<RealtimeTransport>("none");
  const handler = useRef(onUpdate);
  handler.current = onUpdate;

  useEffect(() => {
    if (!orderId) return;
    let closed = false;
    let attempts = 0;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let stop: (() => void) | null = null;
    // Alternate transports so a backend that only implements one still wins.
    let preferSSE = true; // backend contract 2026-08-11: SSE /stream is the supported transport

    const emit = (raw: unknown) => {
      const update = normalizeLivePayload(raw);
      if (update) handler.current(update);
    };

    const scheduleRetry = () => {
      if (closed) return;
      stop = null;
      attempts += 1;
      setState("offline");
      setTransport("none");
      preferSSE = !preferSSE;
      if (attempts > 6) return; // give up: polling owns the screen from here
      retry = setTimeout(connect, Math.min(20_000, 1_500 * attempts));
    };

    const connectSSE = () => {
      setTransport("sse");
      stop = openSSE(withToken(`${API_URL}/customer/orders/${orderId}/stream`), {
        onOpen: () => {
          if (closed) return;
          attempts = 0;
          setState("live");
        },
        onMessage: (data) => {
          try {
            emit(JSON.parse(data));
          } catch {
            /* keep-alive or malformed frame */
          }
        },
        onClose: scheduleRetry,
      });
    };

    const connectWS = () => {
      let socket: WebSocket | null = null;
      setTransport("ws");
      try {
        socket = new WebSocket(
          withToken(`${API_URL.replace(/^http/, "ws")}/customer/orders/${orderId}/stream`),
        );
      } catch (e) {
        logger.debug("ws construct failed", e);
        scheduleRetry();
        return;
      }
      const drop = () => {
        socket = null;
        scheduleRetry();
      };
      socket.onopen = () => {
        if (closed) return;
        attempts = 0;
        setState("live");
      };
      socket.onmessage = (event) => {
        try {
          emit(JSON.parse(String(event.data)));
        } catch {
          /* ignore */
        }
      };
      socket.onerror = drop;
      socket.onclose = drop;
      stop = () => socket?.close();
    };

    function connect() {
      if (closed) return;
      setState((s) => (s === "live" ? s : "connecting"));
      if (preferSSE) connectSSE();
      else connectWS();
    }

    connect();

    // Reconnect promptly when the user comes back to the app.
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active" && !stop && !closed) {
        attempts = 0;
        connect();
      }
    });

    return () => {
      closed = true;
      sub.remove();
      if (retry) clearTimeout(retry);
      stop?.();
      stop = null;
    };
  }, [orderId]);

  return { state, transport };
}
