import { afterEach, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));
const state = vi.hoisted(() => ({ visible: false, filters: [] as Array<[string, unknown]> }));
const download = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client.server", () => {
  const query = {
    select: () => query,
    eq: (key: string, value: unknown) => { state.filters.push([key, value]); return query; },
    or: () => query,
    maybeSingle: async () => ({ data: state.visible ? { image_url: "posters/test.png" } : null }),
  };
  return { supabaseAdmin: { from: () => query, storage: { from: () => ({ download }) } } };
});
import { Route } from "../../routes/api/public/app-content.$id.image";
const get = (Route as unknown as { server: { handlers: { GET: (input: { params: { id: string } }) => Promise<Response> } } }).server.handlers.GET;
afterEach(() => { state.visible = false; state.filters = []; download.mockReset(); });
it("withdrawn content returns no photo and never reads storage", async () => {
  const res = await get({ params: { id: "eaaaf16e-956c-4c8c-bb62-c6c5498cd21a" } });
  expect(res.status).toBe(404);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(state.filters).toContainEqual(["active", true]);
  expect(download).not.toHaveBeenCalled();
});
it("visible photos are not issued as reusable signed links", async () => {
  state.visible = true;
  download.mockResolvedValue({ data: new Blob(["photo"], { type: "image/png" }), error: null });
  const res = await get({ params: { id: "eaaaf16e-956c-4c8c-bb62-c6c5498cd21a" } });
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(await res.text()).toBe("photo");
});