import { getAccessToken } from "./api";

export interface RemoteCartPayload {
  storeId: string | null;
  items: unknown[];
  updatedAt?: number;
}

/** Backend cart route (through the same-origin proxy) per the API contract. */
const UPSTREAM_CART = "/api/proxy/customer/cart";
/** Local fallback used only when the backend cart is unavailable. */
const FALLBACK_CART = "/api/cart";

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

type CartLine = {
  productId?: string;
  quantity?: number;
  selectedOptions?: string[];
};

/** The backend only trusts ids/quantities/options — prices come from products. */
function minimalItems(items: unknown[]) {
  return (items as CartLine[]).map((i) => ({
    productId: i.productId,
    quantity: i.quantity,
    selectedOptions: i.selectedOptions ?? [],
  }));
}

async function readCart(url: string): Promise<RemoteCartPayload | null | false> {
  try {
    const res = await fetch(url, { headers: authHeaders(), credentials: "include" });
    if (!res.ok) return false;
    const body = (await res.json()) as { ok?: boolean; data?: RemoteCartPayload | null };
    if (body?.ok === false) return false;
    return body?.data ?? null;
  } catch {
    return false;
  }
}

/** Loads the signed-in customer's cart from the server (null when none/unauthenticated). */
export async function fetchRemoteCart(): Promise<RemoteCartPayload | null> {
  if (!hasSession()) return null;
  const upstream = await readCart(UPSTREAM_CART);
  if (upstream !== false) return upstream;
  const fallback = await readCart(FALLBACK_CART);
  return fallback === false ? null : fallback;
}

let timer: ReturnType<typeof setTimeout> | null = null;

/** Debounced write-through of the local cart to the server. */
export function pushRemoteCart(payload: RemoteCartPayload) {
  if (typeof window === "undefined" || !hasSession()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    const updatedAt = payload.updatedAt ?? Date.now();

    const writeFallback = () =>
      fetch(FALLBACK_CART, {
        method: "PUT",
        headers: authHeaders(),
        credentials: "include",
        body: JSON.stringify({ ...payload, updatedAt }),
      }).catch(() => {});

    if (!payload.storeId || payload.items.length === 0) {
      void fetch(UPSTREAM_CART, {
        method: "DELETE",
        headers: authHeaders(),
        credentials: "include",
      }).catch(() => {});
      void writeFallback();
      return;
    }

    void fetch(UPSTREAM_CART, {
      method: "PUT",
      headers: authHeaders(),
      credentials: "include",
      body: JSON.stringify({
        storeId: payload.storeId,
        items: minimalItems(payload.items),
        updatedAt,
      }),
    })
      .then((res) => {
        if (!res.ok) void writeFallback();
      })
      .catch(() => {
        void writeFallback();
      });
  }, 600);
}
