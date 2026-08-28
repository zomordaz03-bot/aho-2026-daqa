import Constants from "expo-constants";
import { KEYS } from "./storage";
import { secureGetJSON, secureRemove, secureSetJSON } from "./secure-storage";
import { createLogger } from "./logger";

/**
 * Direct AHO backend client for the rider app.
 * Same contract as the customer app: secure tokens, single-flight refresh,
 * timeouts, backoff retry for idempotent calls, envelope unwrapping.
 */
export const API_URL =
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ??
  "https://aho-psi.vercel.app/api";

const logger = createLogger("api");
const TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 3;

export type AuthTokens = { accessToken?: string; refreshToken?: string };
export type Envelope<T> = { ok?: boolean; data?: T; message?: string; error?: string };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
  /** 0 = network/timeout, i.e. worth retrying. */
  get isNetwork() {
    return this.status === 0;
  }
  get isAuth() {
    return this.status === 401 || this.status === 403;
  }
}

export const auth = {
  get(): AuthTokens | null {
    return secureGetJSON<AuthTokens>(KEYS.tokens);
  },
  set(tokens: AuthTokens) {
    if (!tokens.accessToken && !tokens.refreshToken) return;
    secureSetJSON(KEYS.tokens, tokens);
  },
  clear() {
    secureRemove(KEYS.tokens);
  },
  get isAuthenticated() {
    return Boolean(secureGetJSON<AuthTokens>(KEYS.tokens)?.accessToken);
  },
};

let refreshing: Promise<boolean> | null = null;

function refresh(): Promise<boolean> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const refreshToken = auth.get()?.refreshToken;
    if (!refreshToken) return false;
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        logger.warn("refresh rejected — signing out", { status: res.status });
        auth.clear();
        return false;
      }
      const body = (await res.json()) as Envelope<AuthTokens>;
      if (body?.data?.accessToken) {
        auth.set({ ...auth.get(), ...body.data });
        return true;
      }
    } catch {
      /* offline — keep tokens, surface the network error */
    }
    return false;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const isIdempotent = (m: string) => m === "GET" || m === "HEAD";

export type ApiOptions = RequestInit & { retry?: boolean; timeoutMs?: number };

export async function api<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { retry, timeoutMs = TIMEOUT_MS, ...init } = opts;
  const method = (init.method ?? "GET").toUpperCase();
  const retryable = retry ?? isIdempotent(method);
  const started = Date.now();

  const call = async () => {
    const headers = new Headers({
      "Content-Type": "application/json",
      Accept: "application/json",
    });
    new Headers(init.headers ?? {}).forEach((v: string, k: string) => headers.set(k, v));
    const token = auth.get()?.accessToken;
    if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(`${API_URL}${path}`, { ...init, headers, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  let res: Response | null = null;
  let lastError: ApiError | null = null;

  for (let attempt = 1; attempt <= (retryable ? MAX_ATTEMPTS : 1); attempt++) {
    try {
      res = await call();
    } catch {
      lastError = new ApiError("تعذّر الاتصال بالإنترنت. تأكد من الشبكة وحاول تاني.", 0);
      res = null;
    }

    if (res && res.status === 401 && !path.startsWith("/auth/refresh")) {
      if (await refresh()) {
        try {
          res = await call();
        } catch {
          lastError = new ApiError("تعذّر الاتصال بالإنترنت. تأكد من الشبكة وحاول تاني.", 0);
          res = null;
        }
      }
    }

    const worthRetrying = !res || res.status >= 500 || res.status === 429;
    if (!worthRetrying || attempt === MAX_ATTEMPTS || !retryable) break;

    const backoff = 400 * 2 ** (attempt - 1) + Math.floor(Math.random() * 200);
    logger.debug(`retrying ${method} ${path}`, { attempt, backoff, status: res?.status ?? 0 });
    await sleep(backoff);
  }

  if (!res) throw lastError ?? new ApiError("تعذّر تنفيذ الطلب", 0);

  let body: Envelope<T> | null = null;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    body = null;
  }

  if (!res.ok || body?.ok === false) {
    logger.warn(`${method} ${path} failed`, { status: res.status, ms: Date.now() - started });
    throw new ApiError(body?.message || body?.error || `فشل الطلب (${res.status})`, res.status);
  }

  logger.debug(`${method} ${path}`, { status: res.status, ms: Date.now() - started });
  return (body?.data ?? (body as unknown)) as T;
}
