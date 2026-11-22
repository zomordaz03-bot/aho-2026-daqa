import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), captured: vi.fn() }));
vi.mock("@tanstack/react-start/server-entry", () => ({ default: { fetch: mocks.fetch } }));
vi.mock("../error-capture", () => ({ consumeLastCapturedError: mocks.captured }));
import server from "../../server";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); mocks.fetch.mockReset(); mocks.captured.mockReset(); });
describe("outer API error boundary", () => {
  it.each(["auth/me", "customer/cart"])("handles swallowed cancellation before %s runs", async (path) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.fetch.mockResolvedValue(Response.json({ unhandled: true, message: "HTTPError" }, { status: 500 }));
    mocks.captured.mockReturnValue({ cause: { code: "ECONNRESET", message: "aborted" } });
    const response = await server.fetch(new Request(`https://local.test/api/other/${path}`), {}, {});
    expect(response.status).toBe(502);
    expect((await response.json()).error).toBe("request_interrupted");
  });
  it("handles a directly thrown cancellation", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.fetch.mockRejectedValue(new DOMException("cancelled", "AbortError"));
    const response = await server.fetch(new Request("https://local.test/api/other/auth/me"), {}, {});
    expect(response.status).toBe(502);
    expect((await response.json()).error).toBe("request_interrupted");
  });
  it("keeps genuine API errors as JSON 500 instead of HTML", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.fetch.mockRejectedValue(new Error("unexpected failure"));
    const response = await server.fetch(new Request("https://local.test/api/other/customer/cart"), {}, {});
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe("server_error");
  });
  it("does not rewrite ordinary upstream error payloads", async () => {
    const upstream = Response.json({ ok: false, code: "official-error" }, { status: 500 });
    mocks.fetch.mockResolvedValue(upstream);
    const response = await server.fetch(new Request("https://local.test/api/other/auth/me"), {}, {});
    expect(response).toBe(upstream);
    expect((await response.json()).code).toBe("official-error");
  });
});
 describe("raw proxy entry", () => {
  it.each(["auth/me", "customer/cart"])("bypasses framework body parsing for %s", async (path) => {
    const upstream = vi.fn().mockResolvedValue(Response.json({ ok: true, data: { test: true } }));
    vi.stubGlobal("fetch", upstream);
    mocks.fetch.mockRejectedValue(new Error("framework parser must not run"));
    const request = new Request(`https://local.test/api/proxy/${path}`);
    const read = vi.spyOn(request, "arrayBuffer").mockRejectedValue(new Error("aborted"));
    const response = await server.fetch(request, {}, {});
    expect(response.status).toBe(200);
    expect((await response.json()).data.test).toBe(true);
    expect(read).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(upstream).toHaveBeenCalledWith(`https://www.aho-eg.com/api/${path}`, expect.any(Object));
  });
});
