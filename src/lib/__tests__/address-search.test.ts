import { afterEach, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));
vi.mock("@/lib/customer-session", () => ({ customerSession: vi.fn(async () => ({ user: { id: "test" }, status: 200 })) }));
import { customerSession } from "../customer-session";
import { addressSearchParams, addressSuggestions } from "../../../shared/address-search";
import { Route } from "../../routes/api/public/maps/search";
type Handler = (input: { request: Request }) => Promise<Response>;
const get = (Route as unknown as { server: { handlers: { GET: Handler } } }).server.handlers.GET;
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });
it("search is Arabic, Egyptian, authenticated and never publicly cached", async () => {
  vi.stubEnv("MAPBOX_API_KEY", "test-key"); vi.stubEnv("LOVABLE_API_KEY", "test-gateway");
  const fetch = vi.fn(async () => Response.json({ features: [{ id: "place.1", place_name: "دمياط", center: [31.8, 31.4] }] })); vi.stubGlobal("fetch", fetch);
  const response = await get({ request: new Request("https://app.test/api/public/maps/search?" + addressSearchParams("دمياط", { lat: 31.4, lng: 31.8 })) });
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const call = fetch.mock.calls[0] as unknown as [string, RequestInit] | undefined;
  expect(call?.[0]).toContain("connector-gateway.lovable.dev/mapbox/geocoding/v5/mapbox.places/");
  expect(call?.[0]).toContain("country=eg"); expect(call?.[0]).toContain("language=ar");
  expect(await response.json()).toEqual({ suggestions: [{ id: "place.1", label: "دمياط", lat: 31.4, lng: 31.8 }] });
});
it("a signed-out caller cannot spend Mapbox credentials", async () => {
  vi.mocked(customerSession).mockResolvedValueOnce({ user: null, status: 401 });
  const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
  expect((await get({ request: new Request("https://app.test/api/public/maps/search?q=Damietta") })).status).toBe(401);
  expect(fetch).not.toHaveBeenCalled();
});
it("invalid proximity and excessive queries never reach the provider", async () => {
  const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
  for (const qs of ["q=ab", `q=${"a".repeat(161)}`, "q=Damietta&proximity=31,100"]) {
    expect((await get({ request: new Request(`https://app.test/api/public/maps/search?${qs}`) })).status).toBe(400);
  }
  expect(fetch).not.toHaveBeenCalled();
});
it("provider failure does not invent places or retry against another service", async () => {
  vi.stubEnv("MAPBOX_API_KEY", "test-key"); vi.stubEnv("LOVABLE_API_KEY", "test-gateway");
  const fetch = vi.fn(async () => new Response("scope missing", { status: 403 })); vi.stubGlobal("fetch", fetch);
  const response = await get({ request: new Request("https://app.test/api/public/maps/search?q=Damietta") });
  expect(response.status).toBe(502); expect(await response.json()).toEqual({ error: "تعذر البحث عن المكان" });
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("invalid provider coordinates never become delivery pins", () => {
  expect(addressSuggestions({ features: [{ id: "bad", place_name: "bad", center: [31, 100] }, { id: "missing", place_name: "missing" }] })).toEqual([]);
});