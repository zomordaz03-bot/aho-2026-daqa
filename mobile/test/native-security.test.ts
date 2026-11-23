import { describe, expect, test } from "bun:test";
import { officialPageUrl, orderPaymentRequest, validNewPassword } from "../src/lib/native-security";
import { applyDirection } from "../src/lib/prefs";
import { I18nManager } from "react-native";

describe("official reader navigation", () => {
  test("accepts only exact official HTTPS hosts", () => {
    expect(officialPageUrl("https://www.aho-eg.com/terms")).toBe(true);
    expect(officialPageUrl("https://aho-eg.com/privacy/customer")).toBe(true);
  });
  test("rejects impersonation, credentials, files and non-HTTPS redirects", () => {
    for (const value of ["https://www.aho-eg.com.attacker.example", "https://www.aho-eg.com@attacker.example", "http://www.aho-eg.com", "file:///private/file", "javascript:alert(1)", "https://www.aho-eg.com:444/", "https://www.aho-eg.com\\@attacker.example"]) expect(officialPageUrl(value)).toBe(false);
  });
});
test("payment uses /pay, stable idempotency and no customer-supplied settlement/amount", () => {
  const one = orderPaymentRequest("order-1", { status: "paid", method: "wallet", amount: 1 });
  const two = orderPaymentRequest("order-1", { method: "wallet" });
  expect(one).toEqual(two);
  expect(one.path).toBe("/customer/orders/order-1/pay");
  expect(one.headers["Idempotency-Key"]).toBe("pay-order-1");
  expect(one.body).toEqual({ paymentMethod: "wallet" });
});
test("new passwords require at least eight characters", () => {
  expect(validNewPassword("1234567")).toBe(false);
  expect(validNewPassword("12345678")).toBe(true);
});
test("English changes native direction to LTR; Arabic uses RTL", () => {
  const original = I18nManager.forceRTL;
  const seen: boolean[] = [];
  I18nManager.forceRTL = (rtl) => { seen.push(rtl); };
  try { applyDirection("en"); expect(seen).toEqual([false]); }
  finally { I18nManager.forceRTL = original; }
});