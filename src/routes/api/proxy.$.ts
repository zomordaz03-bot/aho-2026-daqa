import { createFileRoute } from "@tanstack/react-router";

import { PRODUCTION_API_URL as UPSTREAM } from "@/lib/backend-config";

async function handle({ request, params }: { request: Request; params: { _splat?: string } }) {
  const rest = params._splat ?? "";
  const url = new URL(request.url);
  const target = `${UPSTREAM}/${rest}${url.search}`;

  const headers = new Headers();
  const ct = request.headers.get("content-type");
  if (ct) headers.set("content-type", ct);
  const accept = request.headers.get("accept");
  if (accept) headers.set("accept", accept);
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  const auth = request.headers.get("authorization");
  if (auth) headers.set("authorization", auth);

  const method = request.method.toUpperCase();
  const init: RequestInit = { method, headers, redirect: "manual" };
  if (method !== "GET" && method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch (err) {
    // Upstream unreachable (DNS/TLS/timeout): return a clean JSON error
    // instead of an unhandled 500 that blanks the app.
    return Response.json(
      { ok: false, error: "upstream_unreachable", message: "السيرفر مش متاح دلوقتي، حاول تاني" },
      { status: 502 },
    );
  }

  const outHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const k = key.toLowerCase();
    if (k === "content-encoding" || k === "content-length" || k === "transfer-encoding") return;
    if (k === "set-cookie") {
      // Strip Domain attribute so cookies apply to current host
      const rewritten = value.replace(/;\s*Domain=[^;]+/gi, "");
      outHeaders.append("set-cookie", rewritten);
      return;
    }
    outHeaders.set(key, value);
  });

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: outHeaders,
  });
}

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
