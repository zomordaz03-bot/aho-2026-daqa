import { createFileRoute } from "@tanstack/react-router";
import { customerSession } from "@/lib/customer-session";
import { TILE_CACHE_CONTROL, tileCoordinates, resolveMapStyle, logMapFailure, tileUnavailable } from "@/lib/map-tiles";

/**
 * Mapbox raster tile proxy.
 * The access token stays on the server; web + mobile clients only ever see
 * this same-origin, style-versioned tile URL.
 */
export const Route = createFileRoute("/api/public/maps/tiles/$z/$x/$y")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const session = await customerSession(request);
        if (!session.user) return Response.json({ error: "غير مصرح" }, { status: session.status, headers: { "cache-control": "no-store" } });
        const key = process.env["MAPBOX_API_KEY"], gatewayKey = process.env["LOVABLE_API_KEY"];
        if (!key || !gatewayKey) return tileUnavailable();
        const coords = tileCoordinates(params.z, params.x, params.y);
        if (!coords) return tileUnavailable(404);
        const { z, x, y, retina } = coords;

        const url = new URL(request.url);
        const style = resolveMapStyle(url.searchParams.get("style") === "dark" ? "dark" : "streets", process.env);

        const upstream = `https://connector-gateway.lovable.dev/mapbox/styles/v1/${style}/tiles/256/${z}/${x}/${y}${
          retina ? "@2x" : ""
        }`;

        try {
        const res = await fetch(upstream, { headers: { Authorization: `Bearer ${gatewayKey}`, "X-Connection-Api-Key": key }, signal: AbortSignal.timeout(15000), redirect: "manual" });
        if (!res.ok) {
          const errorBody = await res.text();
          logMapFailure("tiles", res.status, errorBody, [key, gatewayKey]);
          return tileUnavailable();
        }

        return new Response(res.body, {
          status: 200,
          headers: {
            "content-type": res.headers.get("content-type") ?? "image/png",
            "cache-control": TILE_CACHE_CONTROL,
            "vary": "Authorization",
          },
        });
        } catch { logMapFailure("tiles", 502, "Upstream request failed"); return tileUnavailable(); }
      },
    },
  },
});
