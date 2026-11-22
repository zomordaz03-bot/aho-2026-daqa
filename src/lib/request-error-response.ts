/** Framework failures can happen before a route's own error boundary runs. */
export function apiErrorResponse(request: Request, error: unknown): Response | undefined {
  if (!new URL(request.url).pathname.startsWith("/api/")) return;
  const interrupted = request.signal.aborted || isInterrupted(error);
  return Response.json(
    { ok: false, error: interrupted ? "request_interrupted" : "server_error", message: "السيرفر مش متاح دلوقتي، حاول تاني" },
    { status: interrupted ? 502 : 500, headers: { "cache-control": "no-store" } },
  );
}

function isInterrupted(error: unknown, depth = 0): boolean {
  if (!error || typeof error !== "object" || depth > 4) return false;
  const value = error as { code?: unknown; name?: unknown; message?: unknown; cause?: unknown };
  return value.code === "ECONNRESET" || value.name === "AbortError" ||
    value.message === "aborted" || isInterrupted(value.cause, depth + 1);
}