import type { IncomingMessage, ServerResponse } from "node:http";
import { handleProxy } from "./proxy-handler";

/**
 * Dev-only: serve /api/proxy/* straight from Node before the SSR runner.
 * During SSR program reloads (and when the browser cancels a request) the
 * framework layer answered 500 "before the app handler ran"; this path never
 * depends on that reload state.
 */
export function devProxyMiddleware() {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = (req as IncomingMessage & { originalUrl?: string }).originalUrl ?? req.url ?? "";
    if (!url.startsWith("/api/proxy/")) return next();
    const controller = new AbortController();
    res.on("close", () => { if (!res.writableEnded) controller.abort(); });
    try {
      const method = req.method ?? "GET";
      let body: ArrayBuffer | undefined;
      if (method !== "GET" && method !== "HEAD") {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const joined = Buffer.concat(chunks);
        body = joined.buffer.slice(joined.byteOffset, joined.byteOffset + joined.byteLength) as ArrayBuffer;
      }
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v == null) continue;
        headers.set(k, Array.isArray(v) ? v.join(", ") : v);
      }
      const request = new Request(`http://${req.headers.host ?? "localhost"}${url}`, {
        method, headers, signal: controller.signal, ...(body ? { body } : {}),
      });
      const path = new URL(request.url).pathname.slice("/api/proxy/".length);
      const response = await handleProxy({ request, params: { _splat: path } });
      if (res.destroyed) return;
      const buf = Buffer.from(await response.arrayBuffer());
      res.statusCode = response.status;
      response.headers.forEach((v, k) => {
        if (!["content-encoding", "content-length", "transfer-encoding"].includes(k)) res.setHeader(k, v);
      });
      res.end(buf);
    } catch {
      if (res.destroyed || res.headersSent) return;
      res.statusCode = 502;
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ message: "Upstream unavailable" }));
    }
  };
}
