import { afterEach, expect, it, vi } from "vitest";
import { customerSession, ownedOrder } from "../customer-session";
afterEach(() => vi.unstubAllGlobals());
it("rejects anonymous map and order access before upstream calls", async () => {
  const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
  expect((await customerSession(new Request("https://local.test"))).status).toBe(401);
  expect(fetch).not.toHaveBeenCalled();
});
it("does not mislabel temporary failures as session revocation", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  expect((await customerSession(new Request("https://local.test", { headers: { authorization: "Bearer test" } }))).status).toBe(503);
});
it("rejects another customer's order even with a valid session", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { _id: "order123", customerId: "other", total: 6900 } })));
  expect(await ownedOrder(new Request("https://local.test", { headers: { authorization: "Bearer test" } }), "mine", "order123")).toBeNull();
});
it("allows only the matching customer order", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { _id: "order123", customerId: "mine", total: 6900 } })));
  expect(await ownedOrder(new Request("https://local.test", { headers: { authorization: "Bearer test" } }), "mine", "order123")).toMatchObject({ total: 6900 });
});