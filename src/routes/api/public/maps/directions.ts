import { createFileRoute } from "@tanstack/react-router";
import { customerSession } from "@/lib/customer-session";
import { z } from "zod";

const Coord = z
  .string()
  .regex(/^-?\d{1,3}(\.\d{1,7})?,-?\d{1,3}(\.\d{1,7})?$/)
  .transform((s) => s.split(",").map(Number) as [number, number])
  .refine(([lng, lat]) => Math.abs(lng) <= 180 && Math.abs(lat) <= 90, "خارج النطاق");

const Query = z.object({ from: Coord, to: Coord, profile: z.enum(["driving", "cycling"]).optional() });

/**
 * Rider -> customer route (polyline + live ETA) from Mapbox Directions.
 * Public because both the web PWA and the native apps call it, but it only
 * ever returns geometry for two coordinates the caller already has.
 */
export const Route = createFileRoute("/api/public/maps/directions")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await customerSession(request);
        if (!session.user) return Response.json({ error: "غير مصرح" }, { status: session.status, headers: { "cache-control": "no-store" } });
        const url = new URL(request.url);
        const parsed = Query.safeParse({
          from: url.searchParams.get("from") ?? "",
          to: url.searchParams.get("to") ?? "",
          profile: url.searchParams.get("profile") ?? undefined,
        });
        if (!parsed.success) {
          return Response.json({ error: "إحداثيات غير صالحة" }, { status: 400 });
        }

        const token = process.env["MAPBOX_ACCESS_TOKEN"] ?? "";
        const { from, to, profile = "driving" } = parsed.data;
        const path = `${from[0]},${from[1]};${to[0]},${to[1]}`;
        const upstream =
          `https://api.mapbox.com/directions/v5/mapbox/${profile}/${path}` +
          `?geometries=geojson&overview=full&language=ar&access_token=${encodeURIComponent(token)}`;

        try {
          let res = token ? await fetch(upstream, { signal: AbortSignal.timeout(15000), redirect: "error" }) : null;
          if (!res || !res.ok) {
            // Token missing the directions scope: fall back to public OSRM so
            // the courier still gets a street route instead of a straight line.
            res = await fetch(
              `https://router.project-osrm.org/route/v1/${profile === "cycling" ? "bike" : "driving"}/${path}` +
                `?geometries=geojson&overview=full`,
            );
            if (!res.ok) return Response.json({ error: "تعذر حساب المسار" }, { status: 502 });
          }
          const body = (await res.json()) as {
            routes?: Array<{
              distance?: number;
              duration?: number;
              geometry?: { coordinates?: [number, number][] };
            }>;
          };
          const r = body.routes?.[0];
          if (!r?.geometry?.coordinates?.length) {
            return Response.json({ error: "لا يوجد مسار متاح" }, { status: 404 });
          }
          return Response.json(
            {
              distanceKm: Math.round(((r.distance ?? 0) / 1000) * 10) / 10,
              etaMinutes: Math.max(1, Math.round((r.duration ?? 0) / 60)),
              route: r.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
            },
            { headers: { "cache-control": "no-store" } },
          );
        } catch {
          return Response.json({ error: "تعذر الاتصال بخدمة الخرائط" }, { status: 502 });
        }
      },
    },
  },
});
