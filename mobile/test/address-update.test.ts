import { afterEach, expect, test } from "bun:test";
import { addressesApi } from "../src/lib/addresses";
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

test("moving a saved pin sends PUT and preserves its new coordinates", async () => {
  const input = { line1: "شارع الجمالية بجوار المسجد", zoneId: "zone-1", lat: 31.1812, lng: 31.8643 };
  const calls: { path: string; method?: string; body: unknown }[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ path: new URL(String(url)).pathname, ...(init?.method ? { method: init.method } : {}), body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ data: { _id: "address-1", ...input } }));
  }) as typeof fetch;
  const saved = await addressesApi.update("address-1", input);
  expect(calls).toEqual([{ path: "/api/customer/addresses/address-1", method: "PUT", body: input }]);
  expect(saved.lat).toBe(31.1812);
  expect(saved.lng).toBe(31.8643);
});