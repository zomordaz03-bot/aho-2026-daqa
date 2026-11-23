/** Header-authenticated SSE reader, also accepts a finite proxy response. */
export async function readOrderStream(orderId: string, token: string, signal: AbortSignal, onData: (payload: unknown) => void, onOpen: () => void) {
  const response = await fetch(`/api/proxy/customer/orders/${encodeURIComponent(orderId)}/stream`, {
    signal, credentials: "include", headers: { Accept: "text/event-stream", Authorization: `Bearer ${token}` },
  });
  if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) throw new Error("Stream unavailable");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (!signal.aborted) {
      const result = await reader.read();
      if (result.done) break;
      buffer += decoder.decode(result.value, { stream: true });
      if (buffer.length > 256_000) throw new Error("Stream frame too large");
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        const text = frame.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
        if (!text || signal.aborted) continue;
        try { const data: unknown = JSON.parse(text); onOpen(); onData(data); } catch { /* keepalive or malformed JSON */ }
      }
    }
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}