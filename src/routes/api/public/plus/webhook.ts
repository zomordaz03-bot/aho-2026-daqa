// Deprecated: only verified EasyKash callbacks may activate subscriptions.
import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/plus/webhook")({
  server: { handlers: { POST: async () => Response.json({ ok: false, error: "endpoint_retired" }, { status: 410 }) } },
});
