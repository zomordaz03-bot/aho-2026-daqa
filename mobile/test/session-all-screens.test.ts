import { afterEach, expect, test } from "bun:test";
import { api, auth } from "../src/lib/api";

const originalFetch = globalThis.fetch;
const access = `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))}.s`;
afterEach(() => { globalThis.fetch = originalFetch; auth.clear(); });

for (const path of ["/customer/orders", "/customer/cart", "/customer/wallet", "/customer/addresses", "/customer/notifications", "/auth/me"]) {
  test(`${path} permission rejection preserves saved customer login`, async () => {
    auth.set({ accessToken: access, refreshToken: "saved-refresh" });
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/auth/refresh")) return Response.json({}, { status: 401 });
      if (url.endsWith("/auth/me") && path !== "/auth/me") return Response.json({ data: { name: "Customer" } });
      return Response.json({}, { status: 403 });
    }) as typeof fetch;
    await expect(api(path, { retry: false })).rejects.toThrow();
    expect(auth.get()).toEqual({ accessToken: access, refreshToken: "saved-refresh" });
  });
}