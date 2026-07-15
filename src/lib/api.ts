// API client for AHO backend
// Base URL configurable via VITE_AHO_API_URL. Sends cookies with credentials.

// Route through same-origin proxy to preserve cookies and avoid CORS issues.
const BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_AHO_API_URL || "/api/proxy";

export type ApiEnvelope<T> = { data?: T; ok?: boolean; message?: string };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = unknown>(
  path: string,
  opts: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...opts,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(opts.headers || {}),
    },
  });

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
