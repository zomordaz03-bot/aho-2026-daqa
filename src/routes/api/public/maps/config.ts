import { createFileRoute } from "@tanstack/react-router";
import { mapConfig } from "@/lib/map-tiles";

/** Public style metadata only: no session, tokens, locations or provider calls. */
export const Route = createFileRoute("/api/public/maps/config")({
  server: { handlers: {
    GET: ({ request }) => Response.json(
      mapConfig(new URL(request.url).searchParams.get("style") === "dark" ? "dark" : "streets", process.env),
      { headers: { "cache-control": "no-store" } },
    ),
  } },
});
