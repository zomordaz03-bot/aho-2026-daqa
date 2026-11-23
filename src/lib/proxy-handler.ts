import { PRODUCTION_API_URL as UPSTREAM } from "./backend-config";
import { allowedProxyRoute } from "./security-policy";

export async function handleProxy({ request, params }: { request: Request; params: { _splat?: string } }) {
  // Include request reads and upstream response consumption in the same boundary.
  // fetch() can resolve before a broken connection makes its body reject.
  try {
    const rest = params._splat ?? "";
    const url = new URL(request.url);
    if (!allowedProxyRoute(rest, request.method.toUpperCase()) || url.search.length > 4096) {
      return Response.json({ ok: false, error: "forbidden_route" }, { status: 403, headers: { "cache-control": "no-store" } });
    }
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
    const idempotency = request.headers.get("idempotency-key");
    if (idempotency && /^[A-Za-z0-9_-]{1,128}$/.test(idempotency)) headers.set("idempotency-key", idempotency);

    const method = request.method.toUpperCase();
    const init: RequestInit = {
      method,
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(25_000),
    };
    if (method !== "GET" && method !== "HEAD") {
      init.body = await request.arrayBuffer();
      if (init.body.byteLength > 10 * 1024 * 1024) return Response.json({ error: "too_large" }, { status: 413 });
    }

    // Brief network blips to the official API are common; retry safe reads once.
    let upstream: Response;
    try {
      upstream = await fetch(target, init);
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      if (timedOut || (method !== "GET" && method !== "HEAD")) throw error;
      await new Promise((r) => setTimeout(r, 300));
      upstream = await fetch(target, { ...init, signal: AbortSignal.timeout(15_000) });
    }
    if (upstream.status >= 300 && upstream.status < 400 && upstream.status !== 304) return Response.json({ error: "upstream_redirect_blocked" }, { status: 502 });
    // These endpoints return finite payloads, not event streams. Buffer them so
    // a mid-response disconnect cannot escape after headers have been sent.
    const body = await upstream.arrayBuffer();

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

    outHeaders.set("cache-control", "no-store");
    return new Response([204, 205, 304].includes(upstream.status) ? null : body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: outHeaders,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return Response.json(
      {
        ok: false,
        error: timedOut ? "upstream_timeout" : "upstream_unreachable",
        message: "السيرفر مش متاح دلوقتي، حاول تاني",
      },
      { status: timedOut ? 504 : 502, headers: { "cache-control": "no-store" } },
    );
  }
}

