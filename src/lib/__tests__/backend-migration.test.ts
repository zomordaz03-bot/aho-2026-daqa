import { afterEach, describe, expect, it, vi } from "vitest";
import { PRODUCTION_API_URL } from "../backend-config";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));

import { Route as cart } from "../../routes/api/cart";
import { Route as plus } from "../../routes/api/plus";
import { Route as payments } from "../../routes/api/payments/easykash";
import { Route as prescription } from "../../routes/api/prescription";
import { Route as stores } from "../../routes/api/customer/stores";

type Endpoint = { server: { handlers: Record<string, (input: { request: Request }) => Promise<Response>> } };
const endpoint = (route: unknown) => route as Endpoint;
afterEach(() => vi.unstubAllGlobals());

describe("production migration", () => {
  it("uses the official production API", () => {
    expect(PRODUCTION_API_URL).toBe("https://www.aho-eg.com/api");
  });

  it.each([
    ["cart", cart, "GET"], ["Plus", plus, "GET"],
    ["payments", payments, "GET"], ["prescriptions", prescription, "POST"],
  ])("%s verifies the caller against the migrated server", async (_, route, method) => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ ok: false }, { status: 401 }));
    vi.stubGlobal("fetch", fetch);
    const response = await endpoint(route).server.handlers[method]({ request: new Request("https://local.test/api", {
      method, headers: { authorization: "Bearer test-only" },
    }) });
    expect(fetch).toHaveBeenCalledWith("https://www.aho-eg.com/api/auth/me", expect.objectContaining({ headers: expect.any(Headers) }));
    expect(new Headers(fetch.mock.calls[0][1].headers).get("authorization")).toBe("Bearer test-only");
    expect(response.status).toBe(401);
  });

  it("loads store rows from the migrated server", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ ok: true, data: { items: [{ _id: "store-test" }] } }));
    vi.stubGlobal("fetch", fetch);
    const response = await endpoint(stores).server.handlers.GET({ request: new Request("https://local.test/api/customer/stores") });
    expect(fetch.mock.calls[0][0]).toBe("https://www.aho-eg.com/api/customer/stores?page=1&limit=20");
    expect(response.status).toBe(200);
    expect((await response.json()).data.items).toEqual([{ _id: "store-test" }]);
  });
});