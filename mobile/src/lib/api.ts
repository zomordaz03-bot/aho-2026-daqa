import Constants from "expo-constants";
import { KEYS } from "./storage";
import { secureGetJSON, secureRemove, secureSetJSON } from "./secure-storage";

/**
 * Direct backend client. The native app talks to the AHO REST API itself —
 * there is no web proxy and no shared browser session.
 */
export const API_URL =
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ??
  "https://aho-psi.vercel.app/api";

export type AuthTokens = { accessToken?: string; refreshToken?: string };
export type Envelope<T> = { ok?: boolean; data?: T; message?: string; error?: string };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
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

async function refresh(): Promise<boolean> {
  const refreshToken = auth.get()?.refreshToken;
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      auth.clear();
      return false;
    }
    const body = (await res.json()) as Envelope<AuthTokens>;
    if (body?.data?.accessToken) {
      auth.set({ ...auth.get(), ...body.data });
      return true;
    }
  } catch {
    /* offline — keep tokens, surface the network error to the caller */
  }
  return false;
}

export async function api<T = unknown>(path: string, opts: RequestInit = {}): Promise<T> {
  const call = () => {
    const headers = new Headers({
      "Content-Type": "application/json",
      Accept: "application/json",
    });
    new Headers(opts.headers ?? {}).forEach((v, k) => headers.set(k, v));
    const token = auth.get()?.accessToken;
    if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
    return fetch(`${API_URL}${path}`, { ...opts, headers });
  };

  let res: Response;
  try {
    res = await call();
  } catch {
    throw new ApiError("تعذّر الاتصال بالإنترنت. تأكد من الشبكة وحاول تاني.", 0);
  }

  if (res.status === 401 && !path.startsWith("/auth/refresh")) {
    if (await refresh()) res = await call();
  }

  let body: Envelope<T> | null = null;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    body = null;
  }

  if (!res.ok || body?.ok === false) {
    throw new ApiError(body?.message || body?.error || `فشل الطلب (${res.status})`, res.status);
  }
  return (body?.data ?? (body as unknown)) as T;
}
