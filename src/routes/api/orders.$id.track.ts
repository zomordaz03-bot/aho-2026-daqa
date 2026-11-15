import { createFileRoute } from "@tanstack/react-router";
import { buildTracking, type TrackingSource } from "@/lib/order-tracking.server";

import { PRODUCTION_API_URL as UPSTREAM } from "@/lib/backend-config";

export const Route = createFileRoute("/api/orders/$id/track")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const id = String(params.id || "").trim();
        if (!/^[a-zA-Z0-9_-]{6,64}$/.test(id)) {
          return Response.json({ error: "معرّف الطلب غير صالح" }, { status: 400 });
        }

        const headers = new Headers({ accept: "application/json" });
        const auth = request.headers.get("authorization");
        if (auth) headers.set("authorization", auth);
        const cookie = request.headers.get("cookie");
        if (cookie) headers.set("cookie", cookie);

        let order: TrackingSource | null = null;

        // Preferred: the backend tracking endpoint (status + events + ETA).
        try {
          const res = await fetch(`${UPSTREAM}/customer/orders/${id}/track`, { headers });
          if (res.status === 401 || res.status === 403) {
            return Response.json({ error: "غير مصرح" }, { status: res.status });
          }
          if (res.ok) {
            const body = (await res.json()) as {
              ok?: boolean;
              data?: {
                orderId?: string;
                status?: string;
                etaMinutes?: number;
                updatedAt?: string;
                events?: Array<{ status?: string; at?: string }>;
                rider?: TrackingSource["rider"];
                route?: TrackingSource["route"];
                address?: TrackingSource["address"];
                destination?: TrackingSource["destination"];
                store?: unknown;
                origin?: unknown;
                pickup?: unknown;
              };
            };
            const t = body?.data;
            if (t?.status) {
              order = {
                _id: t.orderId ?? id,
                status: t.status,
                updatedAt: t.updatedAt,
                etaMinutes: t.etaMinutes,
                createdAt: t.events?.[0]?.at,
                rider: t.rider,
                route: t.route,
                address: t.address ?? null,
                destination: t.destination ?? null,
                store: t.store,
                origin: t.origin ?? t.pickup,
                statusHistory: (t.events ?? []).map((e) => ({ status: e.status, at: e.at })),
              };
            }
          }
        } catch {
          order = null;
        }

        // Fallback: derive tracking from the order document.
        if (!order) {
          try {
            const res = await fetch(`${UPSTREAM}/customer/orders/${id}`, { headers });
            if (res.status === 401 || res.status === 403) {
              return Response.json({ error: "غير مصرح" }, { status: res.status });
            }
            if (res.ok) {
              const body = (await res.json()) as unknown;
              const b = body as { data?: TrackingSource } & TrackingSource;
              order = (b?.data ?? b) || null;
            }
          } catch {
            order = null;
          }
        }

        if (!order || !order.status) {
          return Response.json({ error: "الطلب غير موجود" }, { status: 404 });
        }

        const tracking = buildTracking({ ...order, _id: order._id ?? id });
        return Response.json(tracking, {
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});
