import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  insert: vi.fn().mockResolvedValue({ error: null }),
  update: vi.fn(),
  eq: vi.fn().mockResolvedValue({ error: null }),
  payment: vi.fn().mockResolvedValue({
    redirectUrl: "https://easykash.net/DirectPayV1/test",
    providerReference: "test-provider",
  }),
}));

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));
vi.mock("@/lib/customer-session", () => ({
  customerSession: vi.fn().mockResolvedValue({ user: { id: "test-customer" }, status: 200 }),
  ownedOrder: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: vi.fn(() => ({
      insert: mocks.insert,
      update: (...args: unknown[]) => {
        mocks.update(...args);
        return { eq: mocks.eq };
      },
    })),
  },
}));
vi.mock("@/lib/easykash.server", () => ({ createEasyKashPayment: mocks.payment }));

import { Route } from "../../routes/api/payments/easykash";

type Handler = (input: { request: Request }) => Promise<Response>;
const post = (Route as unknown as { server: { handlers: { POST: Handler } } }).server.handlers.POST;
afterEach(() => vi.clearAllMocks());

it.each([
  "https://attacker.example/api/payments/easykash",
  "https://aho-server.online.attacker.example/api/payments/easykash",
  "http://localhost:8080/api/payments/easykash",
  "https://aho-server.online/api/payments/easykash",
])("payment return ignores caller-controlled authority: %s", async (url) => {
  const response = await post({ request: new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "authorization": "Bearer test-only",
      "host": "attacker.example",
      "x-forwarded-host": "attacker.example",
      "origin": "https://attacker.example",
    },
    body: JSON.stringify({ purpose: "wallet_topup", amountPiasters: 1000, method: "card", reference: "aho-test-123456" }),
  }) });
  expect(response.status).toBe(200);
  const expected = "https://aho-server.online/payment-result?ref=aho-test-123456";
  expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ redirect_url: expected }));
  expect(mocks.payment).toHaveBeenCalledWith(expect.objectContaining({ redirectUrl: expected }));
  expect(mocks.payment).toHaveBeenCalledTimes(1);
});