import { createFileRoute } from "@tanstack/react-router";
import { handleProxy as handle } from "@/lib/proxy-handler";

export const Route = createFileRoute("/api/proxy/$")({
  server: {
    handlers: {
      GET: handle,
      POST: handle,
      PUT: handle,
      PATCH: handle,
      DELETE: handle,
    },
  },
});
