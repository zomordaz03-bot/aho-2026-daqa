import { describe, expect, test } from "bun:test";
import { officialPageUrl, orderPaymentRequest, validNewPassword } from "../src/lib/native-security";
import { applyDirection, getLanguage, setLanguage, usePrefs } from "../src/lib/prefs";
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
for (const language of ["ar", "en"] as const) {
  test(`${language} persists its own layout direction on Arabic and English devices`, () => {
    const rtl = language === "ar";
    const originalForce = I18nManager.forceRTL;
    const originalAllow = I18nManager.allowRTL;
    const originalRTL = I18nManager.isRTL;
    const forced: boolean[] = [];
    const allowed: boolean[] = [];
    I18nManager.forceRTL = (value) => { forced.push(value); };
    I18nManager.allowRTL = (value) => { allowed.push(value); };
    try {
      for (const currentRTL of [false, true]) {
        Object.defineProperty(I18nManager, "isRTL", { configurable: true, value: currentRTL });
        // true means the running layout is wrong and the app must reload.
        expect(applyDirection(language)).toBe(currentRTL !== rtl);
      }
      expect(forced).toEqual([rtl, rtl]);
      // English must also disallow RTL, or an Arabic device locale keeps it mirrored.
      expect(allowed).toEqual([rtl, rtl]);
    } finally {
      I18nManager.forceRTL = originalForce;
      I18nManager.allowRTL = originalAllow;
      Object.defineProperty(I18nManager, "isRTL", { configurable: true, value: originalRTL });
    }
  });
}
test("switching to English lays out left-to-right and asks for a reload", () => {
  const originalLanguage = getLanguage();
  try {
    // preload mocks the running layout as RTL.
    expect(setLanguage("en")).toBe(true);
    expect(getLanguage()).toBe("en");
    expect(usePrefs().isRTL).toBe(false);
    expect(usePrefs().t("الإعدادات", "Settings")).toBe("Settings");
    expect(setLanguage("ar")).toBe(false);
    expect(usePrefs().isRTL).toBe(true);
  } finally { setLanguage(originalLanguage); }
});