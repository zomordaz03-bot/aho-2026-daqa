import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));
import { Route } from "../../routes/api/proxy.$";

type Handler = (input: { request: Request; params: { _splat: string } }) => Promise<Response>;
const handlers = (Route as unknown as { server: { handlers: { GET: Handler; POST: Handler } } })
  .server.handlers;
const input = (path: string) => ({
  request: new Request(`https://local.test/api/proxy/${path}`),
  params: { _splat: path },
});
afterEach(() => vi.unstubAllGlobals());

describe("customer proxy failure boundary", () => {
  it.each(["auth/me", "customer/cart"])("handles fetch rejection for %s", async (path) => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const response = await handlers.GET(input(path));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toBe("upstream_unreachable");
  });

  it.each(["auth/me", "customer/cart"])(
    "handles a mid-response disconnect for %s",
    async (path) => {
      const body = new ReadableStream({
        start(controller) {
          controller.error(new Error("connection reset"));
        },
      });
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body)));
      const response = await handlers.GET(input(path));
      expect(response.status).toBe(502);
      expect((await response.json()).error).toBe("upstream_unreachable");
    },
  );

  it("handles an interrupted incoming request before fetching", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const request = new Request("https://local.test/api/proxy/customer/cart", {
      method: "POST",
      body: "{}",
    });
    vi.spyOn(request, "arrayBuffer").mockRejectedValue(new Error("aborted"));
    const response = await handlers.POST({ request, params: { _splat: "customer/cart" } });
    expect(response.status).toBe(502);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("reports a timeout without fabricating an authentication rejection", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("deadline exceeded", "TimeoutError")),
    );
    const response = await handlers.GET(input("auth/me"));
    expect(response.status).toBe(504);
    expect((await response.json()).error).toBe("upstream_timeout");
  });

  it.each([200, 401, 403, 500])("preserves the upstream HTTP %s and payload", async (status) => {
    const payload = { ok: status === 200, code: "official-server-result" };
    const fetch = vi.fn().mockResolvedValue(Response.json(payload, { status }));
    vi.stubGlobal("fetch", fetch);
    const request = new Request("https://local.test/api/proxy/auth/me?detail=1", {
      headers: { authorization: "Bearer test-only" },
    });
    const response = await handlers.GET({ request, params: { _splat: "auth/me" } });
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(payload);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetch).toHaveBeenCalledWith(
      "https://www.aho-eg.com/api/auth/me?detail=1",
      expect.objectContaining({ signal: expect.any(AbortSignal), redirect: "manual" }),
    );
    const options = fetch.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(new Headers(options?.headers).get("authorization")).toBe("Bearer test-only");
  });

  it("preserves bodyless success responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const response = await handlers.GET(input("customer/cart"));
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });
});
