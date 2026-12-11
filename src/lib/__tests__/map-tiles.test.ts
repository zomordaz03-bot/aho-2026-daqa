import { afterEach, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));
vi.mock("@/lib/customer-session", () => ({ customerSession: vi.fn(async () => ({ user: { id: "test" }, status: 200 })) }));
import { TILE_CACHE_SECONDS, TILE_CACHE_CONTROL, tileCoordinates, MAP_TILE_STYLES } from "../map-tiles";
import { Route } from "../../routes/api/public/maps/tiles.$z.$x.$y";
type Handler = (input: { request: Request; params: { z: string; x: string; y: string } }) => Promise<Response>;
const get = (Route as unknown as { server: { handlers: { GET: Handler } } }).server.handlers.GET;
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
it("successful tiles are cacheable for exactly one week", async () => {
  vi.stubEnv("MAPBOX_API_KEY", "test-key"); vi.stubEnv("LOVABLE_API_KEY", "test-gateway");
  const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(new Uint8Array([1]), { headers: { "content-type": "image/png" } })); vi.stubGlobal("fetch", fetch);
  const res = await get({ request: new Request("https://app.test/api/public/maps/tiles/15/19823/13277@2x?style=streets"), params: { z: "15", x: "19823", y: "13277@2x" } });
  expect(TILE_CACHE_SECONDS).toBe(604800); expect(res.headers.get("cache-control")).toBe("private, max-age=604800");
  expect(res.headers.get("vary")).toBe("Authorization");
  expect(fetch.mock.calls[0]?.[0]).toBe(`https://connector-gateway.lovable.dev/mapbox/styles/v1/${MAP_TILE_STYLES.streets}/tiles/256/15/19823/13277@2x`);
});
it("tiles use Worker-compatible redirects and reject redirected upstream responses", async () => {
  vi.stubEnv("MAPBOX_API_KEY", "test-key"); vi.stubEnv("LOVABLE_API_KEY", "test-gateway");
  const fetch = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.redirect !== "manual") throw new Error("Invalid redirect value in Worker");
    return new Response("redirected", { status: 307, headers: { location: "https://example.test/other" } });
  });
  vi.stubGlobal("fetch", fetch);
  const res = await get({ request: new Request("https://app.test/api/public/maps/tiles/1/0/0"), params: { z: "1", x: "0", y: "0" } });
  expect(fetch.mock.calls[0]?.[1]?.redirect).toBe("manual");
  expect(res.status).toBe(307);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(res.headers.get("location")).toBeNull();
});
it("provider errors are never cached or silently converted to free OSM", async () => {
  vi.stubEnv("MAPBOX_API_KEY", "test-key"); vi.stubEnv("LOVABLE_API_KEY", "test-gateway");
  const fetch = vi.fn(async () => new Response("unavailable", { status: 503 })); vi.stubGlobal("fetch", fetch);
  const res = await get({ request: new Request("https://app.test/api/public/maps/tiles/1/0/0@2x"), params: { z: "1", x: "0", y: "0@2x" } });
  expect(res.status).toBe(503); expect(res.headers.get("cache-control")).toBe("no-store"); expect(fetch).toHaveBeenCalledTimes(1);
});
it("tile coordinates reject invalid values", () => {
  expect(tileCoordinates("15", "19823", "13277@2x")).toEqual({ z: 15, x: 19823, y: 13277, retina: true });
  expect(tileCoordinates("15", "32768", "0")).toBeNull(); expect(tileCoordinates("-1", "0", "0")).toBeNull();
  expect(TILE_CACHE_CONTROL.startsWith("private")).toBe(true);
});
