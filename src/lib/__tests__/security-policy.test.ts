import { describe, expect, it } from "vitest";
import { allowedProxyRoute, paymentSchema, paymentTerms, validPaidCallback } from "../security-policy";
import { isSafeRedirect } from "../redirect";

describe("AHO security boundaries", () => {
  it("allows only bounded customer chat reads, sends and read receipts", () => {
    expect(allowedProxyRoute("customer/orders/order_1/chat", "GET")).toBe(true);
    expect(allowedProxyRoute("customer/orders/order_1/chat", "POST")).toBe(true);
    expect(allowedProxyRoute("customer/orders/order_1/chat/read", "POST")).toBe(true);
    expect(allowedProxyRoute("customer/orders/order_1/chat", "DELETE")).toBe(false);
    expect(allowedProxyRoute("customer/orders/order_1/chat", "PATCH")).toBe(false);
    expect(allowedProxyRoute("merchant/orders/order_1/chat", "GET")).toBe(false);
    expect(allowedProxyRoute("customer/orders/order_1/chat/read", "GET")).toBe(false);
  });
  it.each(["admin/users", "customer/admin", "auth/../admin", "customer/%2e%2e/admin", "customer//orders", "customer/orders/abcdef/../../admin"])("blocks proxy route %s", path => {
    expect(allowedProxyRoute(path, "GET")).toBe(false);
  });
  it("allows only exact social sign-in exchanges and methods", () => {
    expect(allowedProxyRoute("auth/oauth/google", "POST")).toBe(true);
    expect(allowedProxyRoute("auth/oauth/apple", "POST")).toBe(true);
    expect(allowedProxyRoute("auth/oauth/google", "GET")).toBe(false);
    expect(allowedProxyRoute("auth/oauth/apple", "DELETE")).toBe(false);
    expect(allowedProxyRoute("auth/oauth/facebook", "POST")).toBe(false);
    expect(allowedProxyRoute("auth/oauth/google/admin", "POST")).toBe(false);
  });
  it("allows customer cart but not arbitrary writes", () => {
    expect(allowedProxyRoute("customer/cart", "PUT")).toBe(true);
    expect(allowedProxyRoute("customer/stores/abcdef", "DELETE")).toBe(false);
  });
  it.each(["//evil.test", "/\\evil.test", "/%5cevil.test", "/%2f%2fevil.test", "/\nevil.test"])("rejects redirect %s", path => expect(isSafeRedirect(path)).toBe(false));
  it("retains valid customer return paths", () => expect(isSafeRedirect("/orders?status=pending")).toBe(true));
  it("does not trust an order amount from a client", () => {
    const p = paymentSchema.parse({ purpose: "order", method: "card", amountPiasters: 1000, reference: "aho-order-abcdef", metadata: { orderId: "abcdef" } });
    expect(paymentTerms(p, { total: 25300, paymentRef: p.reference, status: "pending" }).amount).toBe(25300);
    expect(() => paymentTerms(p)).toThrow();
  });
  it("bounds wallet deposits server-side", () => {
    const mk = (a: number) => paymentSchema.parse({ purpose: "wallet_topup", method: "card", amountPiasters: a });
    expect(paymentTerms(mk(5000)).amount).toBe(5000);
    expect(() => paymentTerms(mk(2_000_100))).toThrow();
  });
  it("rejects unbound order references", () => {
    const p = paymentSchema.parse({ purpose: "order", method: "card", reference: "aho-order-abcdef", metadata: { orderId: "abcdef" } });
    expect(() => paymentTerms(p, { total: 25300, paymentRef: "other", status: "pending" })).toThrow();
  });
  it.each([["single", "monthly", 6900, 9900], ["single", "yearly", 59000, 89000], ["family", "monthly", 11000, 15900], ["family", "yearly", 99000, 149000]])("owns %s %s subscription prices", (plan, cycle, price, renewal) => {
    const p = paymentSchema.parse({ purpose: "plus_subscription", method: "card", amountPiasters: 1000, metadata: { plan, cycle, pricePiasters: 1, renewalPricePiasters: 1, trialDays: 60 } });
    const terms = paymentTerms(p);
    expect(terms.amount).toBe(price);
    expect(terms.metadata).toMatchObject({ renewalPricePiasters: renewal, trialDays: 7 });
  });
  it("matches paid amount, currency and provider reference", () => {
    const intent = { amount_piasters: 6900, currency: "EGP", provider_reference: "gateway-123" };
    const payload = { amount: "69.00", currency: "EGP", easykashRef: "gateway-123" };
    expect(validPaidCallback(payload, intent)).toBe(true);
    expect(validPaidCallback({ ...payload, amount: 10 }, intent)).toBe(false);
    expect(validPaidCallback({ ...payload, currency: "USD" }, intent)).toBe(false);
    expect(validPaidCallback({ ...payload, easykashRef: "other" }, intent)).toBe(false);
    expect(validPaidCallback({ currency: "EGP" }, intent)).toBe(false);
  });
});
 it("allows only exact checkout verification endpoints and methods", () => {
  expect(allowedProxyRoute("customer/checkout/verification", "GET")).toBe(true);
  expect(allowedProxyRoute("customer/checkout/request-otp", "POST")).toBe(true);
  expect(allowedProxyRoute("customer/checkout/verify-otp", "POST")).toBe(true);
  expect(allowedProxyRoute("customer/checkout/verification", "POST")).toBe(false);
  expect(allowedProxyRoute("customer/checkout/request-otp", "GET")).toBe(false);
  expect(allowedProxyRoute("customer/checkout/admin", "POST")).toBe(false);
 });
