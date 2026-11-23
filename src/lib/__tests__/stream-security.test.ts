import { afterEach, expect, it, vi } from "vitest";
import { readOrderStream } from "../stream-reader";
afterEach(() => vi.unstubAllGlobals());
it("stream keeps JWT out of URLs and receives status frames with header authentication", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response('event: status_changed\ndata: {"status":"accepted"}\n\n', { headers: { "content-type": "text/event-stream" } }));
  vi.stubGlobal("fetch", fetcher);
  const frames: unknown[] = [];
  await readOrderStream("order-1", "private-token", new AbortController().signal, (frame) => frames.push(frame), () => {});
  expect(fetcher.mock.calls[0]?.[0]).toBe("/api/proxy/customer/orders/order-1/stream");
  expect(fetcher.mock.calls[0]?.[1].headers.Authorization).toBe("Bearer private-token");
  expect(frames).toEqual([{ status: "accepted" }]);
});