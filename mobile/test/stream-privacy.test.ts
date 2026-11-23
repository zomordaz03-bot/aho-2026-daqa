import { afterEach, expect, test } from "bun:test";
import { auth } from "../src/lib/api";
import { openSSE, orderStreamUrl } from "../src/lib/realtime";
const original = globalThis.XMLHttpRequest;
afterEach(() => { globalThis.XMLHttpRequest = original; auth.clear(); });
test("native SSE sends credentials only in Authorization and receives an update", () => {
  auth.set({ accessToken: "stream-secret" }, "customer");
  const headers = new Map<string, string>();
  let requested = "";
  let aborted = false;
  class RequestStub {
    readyState = 0; status = 200; responseText = "";
    onreadystatechange: (() => void) | null = null;
    open(_method: string, url: string) { requested = url; }
    setRequestHeader(key: string, value: string) { headers.set(key, value); }
    getResponseHeader() { return "text/event-stream"; }
    abort() { aborted = true; }
    send() {
      this.readyState = 2; this.onreadystatechange?.();
      this.responseText = 'data: {"status":"accepted"}\n\n';
      this.readyState = 3; this.onreadystatechange?.();
    }
  }
  globalThis.XMLHttpRequest = RequestStub as unknown as typeof XMLHttpRequest;
  const messages: string[] = [];
  const stop = openSSE(orderStreamUrl("o1"), { onOpen() {}, onClose() {}, onMessage: (message) => messages.push(message) });
  expect(new URL(requested).search).toBe("");
  expect(requested.includes("stream-secret")).toBe(false);
  expect(headers.get("Authorization")).toBe("Bearer stream-secret");
  expect(messages).toEqual(['{"status":"accepted"}']);
  stop(); expect(aborted).toBe(true);
});