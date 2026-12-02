import { api } from "./api";
import type { EarningsSummary, LatLng, RiderOrder, RiderOrderStatus, RiderProfile } from "./types";

/**
 * Repository layer for /rider/* — screens never call `api()` directly, so
 * envelope shapes and query building live in one place.
 */

type ListEnvelope<T> = { items?: T[]; total?: number; hasMore?: boolean } | T[];

function toList<T>(data: ListEnvelope<T>) {
  if (Array.isArray(data)) return { items: data, total: data.length, hasMore: false };
  return { items: data.items ?? [], total: data.total, hasMore: Boolean(data.hasMore) };
}

function qs(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || v === "all") continue;
    search.set(k, String(v));
  }
  const out = search.toString();
  return out ? `?${out}` : "";
}

export const authRepo = {
  /** عقد 2026-09-03: /rider/auth/login هو المسار المعتمد، و/auth/request-otp fallback. */
  requestOtp: async (phone: string) => {
    try {
      return await api<{ sent: boolean }>("/rider/auth/login", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
    } catch {
      return api<{ sent: boolean }>("/auth/request-otp", {
        method: "POST",
        body: JSON.stringify({ phone, role: "rider" }),
      });
    }
  },
  verifyOtp: (phone: string, code: string) =>
    api<{ accessToken: string; refreshToken: string; user: RiderProfile }>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ phone, code, role: "rider", client: "mobile" }),
    }),
  me: () => api<RiderProfile>("/rider/me"),
  logout: () => api("/auth/logout", { method: "POST" }),
};

export const shiftRepo = {
  /** Online/offline toggle — backend stops dispatching when offline. */
  setOnline: (isOnline: boolean) =>
    api<{ isOnline: boolean }>("/rider/status", {
      method: "PATCH",
      body: JSON.stringify({ isOnline }),
    }),
};

export const ordersRepo = {
  /** Dispatch pool: orders offered to this rider's zone. */
  async available(params: { page?: number; limit?: number } = {}) {
    return toList(await api<ListEnvelope<RiderOrder>>(`/rider/orders/available${qs(params)}`));
  },
  /** Orders currently assigned to this rider (accepted → on_the_way). */
  async active() {
    return toList(await api<ListEnvelope<RiderOrder>>("/rider/orders/active")).items;
  },
  async history(params: { page?: number; limit?: number; from?: string; to?: string } = {}) {
    return toList(await api<ListEnvelope<RiderOrder>>(`/rider/orders${qs(params)}`));
  },
  get: (id: string) => api<RiderOrder>(`/rider/orders/${id}`),

  accept: (id: string) =>
    api<RiderOrder>(`/rider/orders/${id}/accept`, {
      method: "POST",
      headers: { "Idempotency-Key": `accept-${id}` },
    }),
  reject: (id: string, reason?: string) =>
    api(`/rider/orders/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }),

  /**
   * Lifecycle actions (backend contract 2026-09-03). Each has a dedicated
   * endpoint; the generic PATCH /status stays as a fallback.
   */
  pickup: (id: string) => lifecycle(id, "pickup", "picked_up"),
  onTheWay: (id: string) => lifecycle(id, "on-the-way", "on_the_way"),
  /** الوصول لعنوان العميل (geofence 400م) — العميل بيشوفها arrived. */
  arrived: (id: string) => lifecycle(id, "arrived", "arrived"),
  deliver: (id: string) => lifecycle(id, "deliver", "delivered"),
  cancel: (id: string, reason?: string) =>
    api<RiderOrder>(`/rider/orders/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  updateStatus: (id: string, status: RiderOrderStatus) =>
    api<RiderOrder>(`/rider/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Idempotency-Key": `${id}-${status}` },
      body: JSON.stringify({ status }),
    }),

  /** Cash-on-delivery settlement at hand-over. */
  collect: (id: string, amount: number) =>
    api(`/rider/orders/${id}/collect`, { method: "POST", body: JSON.stringify({ amount }) }),
};

async function lifecycle(id: string, path: string, status: string) {
  try {
    return await api<RiderOrder>(`/rider/orders/${id}/${path}`, {
      method: "POST",
      headers: { "Idempotency-Key": `${id}-${status}` },
    });
  } catch {
    return api<RiderOrder>(`/rider/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Idempotency-Key": `${id}-${status}` },
      body: JSON.stringify({ status }),
    });
  }
}

export const locationRepo = {
  /** Fire-and-forget ping; backend fans it out to the customer via SSE. */
  ping: (point: LatLng & { orderId?: string; heading?: number; speed?: number; at?: string }) =>
    api("/rider/location", {
      method: "POST",
      // الباك اند بيقبل timestamp (ISO/Unix) و`at` لسه مدعوم.
      body: JSON.stringify({ timestamp: point.at ?? new Date().toISOString(), ...point }),
      retry: false,
    }),
  /** Flags a fake-GPS attempt for operations review; the mocked point itself is never sent. */
  reportMock: (input: { orderId?: string; at: string }) =>
    api("/rider/location/mock-detected", { method: "POST", body: JSON.stringify(input), retry: false }),
  /** Buffered pings flushed after an offline window. */
  batch: (points: Array<LatLng & { orderId?: string; at: string }>) =>
    api("/rider/location/batch", { method: "POST", body: JSON.stringify({ points }), retry: false }),
};

export const earningsRepo = {
  summary: () => api<EarningsSummary>("/rider/earnings"),
  async payouts(params: { page?: number } = {}) {
    return toList(
      await api<ListEnvelope<{ _id: string; amount: number; status: string; createdAt: string }>>(
        `/rider/payouts${qs(params)}`,
      ),
    );
  },
};

export const devicesRepo = {
  register: (token: string, platform: "ios" | "android") =>
    api("/rider/devices", {
      method: "POST",
      body: JSON.stringify({ pushToken: token, token, platform }),
    }),
  unregister: (token: string) =>
    api("/rider/devices", { method: "DELETE", body: JSON.stringify({ token }) }),
};
