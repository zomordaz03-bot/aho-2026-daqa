import { createFileRoute } from "@tanstack/react-router";
import { customerSession } from "@/lib/customer-session";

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
        const token = process.env["MAPBOX_ACCESS_TOKEN"];
        if (!token) return new Response("Map token not configured", { status: 503 });

        const z = Number(params.z);
        const x = Number(params.x);
        // "512" or "512@2x" (retina)
        const raw = String(params.y);
        const retina = raw.endsWith("@2x");
        const y = Number(raw.replace("@2x", ""));

        if (!Number.isInteger(z) || z < 0 || z > 22) return new Response("bad z", { status: 400 });
        const max = 2 ** z;
        if (!Number.isInteger(x) || x < 0 || x >= max) return new Response("bad x", { status: 400 });
        if (!Number.isInteger(y) || y < 0 || y >= max) return new Response("bad y", { status: 400 });

        const url = new URL(new URL(request.url).search, "https://api.mapbox.com");
        const style = url.searchParams.get("style") === "dark" ? "dark-v11" : "streets-v12";

        const upstream = `https://api.mapbox.com/styles/v1/mapbox/${style}/tiles/512/${z}/${x}/${y}${
          retina ? "@2x" : ""
        }?access_token=${encodeURIComponent(token)}`;

        try {
        let res = await fetch(upstream, { signal: AbortSignal.timeout(15000), redirect: "error" });
        if (!res.ok) {
          // Token missing the styles:tiles scope (403) or Mapbox down:
          // fall back to OSM so the courier map still renders.
          res = await fetch(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`, {
            headers: { "user-agent": "AHO-Delivery/1.0 (+https://aho-server.online)" }, signal: AbortSignal.timeout(15000), redirect: "error",
          });
          if (!res.ok) return new Response("tile unavailable", { status: 502 });
        }

        return new Response(res.body, {
          status: 200,
          headers: {
            "content-type": res.headers.get("content-type") ?? "image/png",
            "cache-control": "no-store",
          },
        });
        } catch { return Response.json({ error: "tile_unavailable" }, { status: 502 }); }
      },
    },
  },
});
