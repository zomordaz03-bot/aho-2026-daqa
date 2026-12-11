import { createFileRoute } from "@tanstack/react-router";
import { customerSession } from "@/lib/customer-session";
import { TILE_CACHE_CONTROL, tileCoordinates, MAP_TILE_STYLES } from "@/lib/map-tiles";

/**
 * Mapbox raster tile proxy.
 * The access token stays on the server; web + mobile clients only ever see
 * this same-origin tile URL. Tiles are immutable, so we cache them hard.
 */
export const Route = createFileRoute("/api/public/maps/tiles/$z/$x/$y")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const session = await customerSession(request);
        if (!session.user) return Response.json({ error: "غير مصرح" }, { status: session.status, headers: { "cache-control": "no-store" } });
        const key = process.env["MAPBOX_API_KEY"], gatewayKey = process.env["LOVABLE_API_KEY"];
        if (!key || !gatewayKey) return new Response("Map connection not configured", { status: 503, headers: { "cache-control": "no-store" } });
        const coords = tileCoordinates(params.z, params.x, params.y);
        if (!coords) return new Response("bad tile", { status: 400, headers: { "cache-control": "no-store" } });
        const { z, x, y, retina } = coords;

        const url = new URL(new URL(request.url).search, "https://api.mapbox.com");
        const style = url.searchParams.get("style") === "dark" ? MAP_TILE_STYLES.dark : MAP_TILE_STYLES.streets;

        const upstream = `https://connector-gateway.lovable.dev/mapbox/styles/v1/${style}/tiles/256/${z}/${x}/${y}${
          retina ? "@2x" : ""
        }`;

        try {
        const res = await fetch(upstream, { headers: { Authorization: `Bearer ${gatewayKey}`, "X-Connection-Api-Key": key }, signal: AbortSignal.timeout(15000), redirect: "manual" });
        if (!res.ok) {
          const errorBody = await res.text();
          console.error(`Mapbox tiles [${res.status}]: ${errorBody}`);
          return Response.json({ error: "tile_unavailable", providerStatus: res.status, message: errorBody }, { status: res.status, headers: { "cache-control": "no-store" } });
        }

        return new Response(res.body, {
          status: 200,
          headers: {
            "content-type": res.headers.get("content-type") ?? "image/png",
            "cache-control": TILE_CACHE_CONTROL,
            "vary": "Authorization",
          },
        });
        } catch { return Response.json({ error: "tile_unavailable" }, { status: 502, headers: { "cache-control": "no-store" } }); }
      },
    },
  },
});
