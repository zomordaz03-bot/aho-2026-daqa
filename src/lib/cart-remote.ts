import { getAccessToken } from "./api";

export interface RemoteCartPayload {
  storeId: string | null;
  items: unknown[];
  updatedAt?: number;
}

function authHeaders(): HeadersInit {
  const token = getAccessToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function hasSession(): boolean {
  return Boolean(getAccessToken());
}

/** Loads the signed-in customer's cart from the server (null when none/unauthenticated). */
export async function fetchRemoteCart(): Promise<RemoteCartPayload | null> {
  if (!hasSession()) return null;
  try {
    const res = await fetch("/api/cart", {
      headers: authHeaders(),
      credentials: "include",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { ok?: boolean; data?: RemoteCartPayload | null };
    return body?.data ?? null;
  } catch {
    return null;
  }
}

let timer: ReturnType<typeof setTimeout> | null = null;

/** Debounced write-through of the local cart to the server. */
export function pushRemoteCart(payload: RemoteCartPayload) {
  if (typeof window === "undefined" || !hasSession()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void fetch("/api/cart", {
      method: "PUT",
      headers: authHeaders(),
      credentials: "include",
      body: JSON.stringify(payload),
    }).catch(() => {});
  }, 600);
}
