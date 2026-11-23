import { afterEach, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));
import { Route as Plus } from "../../routes/api/plus";
import { Route as Directions } from "../../routes/api/public/maps/directions";
import { Route as Tiles } from "../../routes/api/public/maps/tiles.$z.$x.$y";
import { Route as Track } from "../../routes/api/orders.$id.track";
type Handler = (input: { request: Request; params: { id: string; z: string; x: string; y: string } }) => Promise<Response>;
function handler(route: unknown, method: string): Handler {
  const h = (route as { server: { handlers: Record<string, Handler> } }).server.handlers[method];
  if (!h) throw new Error("handler missing");
  return h;
}
afterEach(() => vi.unstubAllGlobals());
it.each([["directions", Directions], ["tiles", Tiles], ["tracking", Track]])("%s rejects anonymous access", async (_, route) => {
  const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
  const res = await handler(route, "GET")({ request: new Request("https://local.test/api/public/maps/directions"), params: { id: "order123", z: "1", x: "0", y: "0" } });
  expect(res.status).toBe(401);
  expect(fetch).not.toHaveBeenCalled();
});
it("signed-in customers cannot activate Plus without a payment reference", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { _id: "mine" } })));
  const res = await handler(Plus, "POST")({ request: new Request("https://local.test/api/plus", {
    method: "POST", headers: { authorization: "Bearer test", "content-type": "application/json" },
    body: JSON.stringify({ plan: "family", cycle: "yearly", pricePiasters: 1, trialDays: 60 }),
  }), params: { id: "", z: "", x: "", y: "" } });
  expect(res.status).toBe(400);
});