/**
 * Tiny leveled logger.
 *
 * Everything the app logs goes through here so we can (a) silence noisy
 * levels in release builds and (b) redact anything that looks like a token
 * before it reaches a crash reporter or the Metro console.
 */

import { privateText } from "./private-text";
export type LogLevel = "debug" | "info" | "warn" | "error";

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

// __DEV__ is injected by the React Native runtime.
declare const __DEV__: boolean;
const MIN: LogLevel = typeof __DEV__ !== "undefined" && __DEV__ ? "debug" : "warn";

const SECRET_KEYS = /^(authorization|accesstoken|refreshtoken|token|password|otp|code|email|phone|address|line1|line2|lat|lng|latitude|longitude)$/i;

function redact(value: unknown, depth = 0): unknown {
  if (value == null) return value;
  if (depth > 3) return "[redacted]";
  if (typeof value === "string") return privateText(value).slice(0, 300);
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => redact(v, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SECRET_KEYS.test(k) ? "«redacted»" : redact(v, depth + 1);
    }
    return out;
  }
  return value;
}

type Sink = (level: LogLevel, scope: string, message: string, data?: unknown) => void;

const sinks = new Set<Sink>();

/** Register an extra sink (e.g. Sentry) without touching call sites. */
export function addLogSink(sink: Sink) {
  sinks.add(sink);
  return () => sinks.delete(sink);
}

function emit(level: LogLevel, scope: string, message: string, data?: unknown) {
  if (ORDER[level] < ORDER[MIN]) return;
  const safe = data === undefined ? undefined : redact(data);
  const cleanMessage = privateText(message);
  const line = `[AHO/${scope}] ${cleanMessage}`;
  if (level === "error") console.error(line, safe ?? "");
  else if (level === "warn") console.warn(line, safe ?? "");
  else console.log(line, safe ?? "");
  sinks.forEach((sink) => {
    try {
      sink(level, scope, cleanMessage, safe);
    } catch {
      /* a broken sink must never break the app */
    }
  });
}

export function createLogger(scope: string) {
  return {
    debug: (message: string, data?: unknown) => emit("debug", scope, message, data),
    info: (message: string, data?: unknown) => emit("info", scope, message, data),
    warn: (message: string, data?: unknown) => emit("warn", scope, message, data),
    error: (message: string, data?: unknown) => emit("error", scope, message, data),
  };
}

export const log = createLogger("app");
