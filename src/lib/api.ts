// API client for AHO backend.
// Always route through the same-origin proxy to preserve auth cookies and avoid CORS issues.
const BASE_URL = "/api/proxy";
const AUTH_STORAGE_KEY = "aho_auth_tokens";

export type ApiEnvelope<T> = { data?: T; ok?: boolean; message?: string };
export type AuthTokens = { accessToken?: string; refreshToken?: string };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getStoredTokens(): AuthTokens | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthTokens) : null;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return getStoredTokens()?.accessToken ?? null;
}


export function setAuthTokens(tokens: AuthTokens) {
  if (typeof window === "undefined") return;
  if (!tokens.accessToken && !tokens.refreshToken) return;
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(tokens));
}

export function clearAuthTokens() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}

function buildHeaders(opts: RequestInit) {
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "application/json",
  });
  new Headers(opts.headers || {}).forEach((value, key) => headers.set(key, value));

  const token = getStoredTokens()?.accessToken;
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return headers;
}

async function refreshAccessToken() {
  const refreshToken = getStoredTokens()?.refreshToken;
  if (!refreshToken) return false;

  const res = await fetch(`${BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) {
    clearAuthTokens();
    return false;
  }

  const body = (await res.json().catch(() => null)) as ApiEnvelope<AuthTokens> | null;
  if (body?.data?.accessToken) {
    setAuthTokens(body.data);
    return true;
  }
  return false;
}

export async function api<T = unknown>(
  path: string,
  opts: RequestInit = {}
): Promise<T> {
  const makeRequest = () => fetch(`${BASE_URL}${path}`, {
    ...opts,
    credentials: "include",
    headers: buildHeaders(opts),
  });

  let res = await makeRequest();
  if (res.status === 401 && path !== "/auth/refresh" && path !== "/auth/logout") {
    const refreshed = await refreshAccessToken();
    if (refreshed) res = await makeRequest();
  }

  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T>;
  } catch {
    // ignore
  }

  if (!res.ok) {
    throw new ApiError(
      body?.message || `فشل الاتصال بالخادم (${res.status})`,
      res.status
    );
  }
  return (body?.data ?? (body as unknown)) as T;
}

export const apiBaseUrl = BASE_URL;
