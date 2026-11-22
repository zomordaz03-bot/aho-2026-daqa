import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), captured: vi.fn() }));
vi.mock("@tanstack/react-start/server-entry", () => ({ default: { fetch: mocks.fetch } }));
vi.mock("../error-capture", () => ({ consumeLastCapturedError: mocks.captured }));
import server from "../../server";

afterEach(() => { vi.restoreAllMocks(); mocks.fetch.mockReset(); mocks.captured.mockReset(); });
describe("outer API error boundary", () => {
  it.each(["auth/me", "customer/cart"])("handles swallowed cancellation before %s runs", async (path) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.fetch.mockResolvedValue(Response.json({ unhandled: true, message: "HTTPError" }, { status: 500 }));
    mocks.captured.mockReturnValue({ cause: { code: "ECONNRESET", message: "aborted" } });
    const response = await server.fetch(new Request(`https://local.test/api/proxy/${path}`), {}, {});
    expect(response.status).toBe(502);
    expect((await response.json()).error).toBe("request_interrupted");
  });
  it("handles a directly thrown cancellation", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.fetch.mockRejectedValue(new DOMException("cancelled", "AbortError"));
    const response = await server.fetch(new Request("https://local.test/api/proxy/auth/me"), {}, {});
    expect(response.status).toBe(502);
    expect((await response.json()).error).toBe("request_interrupted");
  });
  it("keeps genuine API errors as JSON 500 instead of HTML", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.fetch.mockRejectedValue(new Error("unexpected failure"));
    const response = await server.fetch(new Request("https://local.test/api/proxy/customer/cart"), {}, {});
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe("server_error");
  });
  it("does not rewrite ordinary upstream error payloads", async () => {
    const upstream = Response.json({ ok: false, code: "official-error" }, { status: 500 });
    mocks.fetch.mockResolvedValue(upstream);
    const response = await server.fetch(new Request("https://local.test/api/proxy/auth/me"), {}, {});
    expect(response).toBe(upstream);
    expect((await response.json()).code).toBe("official-error");
  });
});