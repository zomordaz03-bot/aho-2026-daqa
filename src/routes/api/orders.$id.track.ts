import { createFileRoute } from "@tanstack/react-router";
import { customerSession, ownedOrder } from "@/lib/customer-session";



export const Route = createFileRoute("/api/orders/$id/track")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const id = String(params.id || "").trim();
        if (!/^[a-zA-Z0-9_-]{6,64}$/.test(id)) {
          return Response.json({ error: "معرّف الطلب غير صالح" }, { status: 400 });
        }

        const session = await customerSession(request);
        if (!session.user) return Response.json({ error: "غير مصرح" }, { status: session.status, headers: { "cache-control": "no-store" } });
        let record: Record<string, unknown> | null;
        try { record = await ownedOrder(request, session.user.id, id); }
        catch { return Response.json({ error: "الخدمة غير متاحة" }, { status: 503 }); }
        if (!record) return Response.json({ error: "الطلب غير موجود" }, { status: 404 });
        const { buildTracking } = await import("@/lib/order-tracking.server");
        const order = record as unknown as Parameters<typeof buildTracking>[0];
        const tracking = buildTracking({ ...order, _id: order._id ?? id });
        return Response.json(tracking, {
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});
