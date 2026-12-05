import { afterEach, expect, test } from "bun:test";
import { api, API_URL } from "../../rider/src/lib/api";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

test("rider requests use the official production origin when no explicit config is set", async () => {
  let requestedUrl = "";
  globalThis.fetch = (async (input: string | URL | Request) => {
    requestedUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    return Response.json({ data: { documentsVerified: false, isVerified: true } });
  }) as typeof fetch;
  const profile = await api<{ documentsVerified: boolean; isVerified: boolean }>("/rider/me");
  expect(API_URL).toBe("https://www.aho-eg.com/api");
  expect(requestedUrl).toBe("https://www.aho-eg.com/api/rider/me");
  expect(profile).toEqual({ documentsVerified: false, isVerified: true });
});