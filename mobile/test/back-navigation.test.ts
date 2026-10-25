import { expect, test } from "bun:test";
import { backFallback, goBackSafely } from "../src/lib/back-navigation";

test("back returns to previous screen when history exists", () => {
  const calls: string[] = [];
  goBackSafely({ canGoBack: () => true, back: () => calls.push("back"), replace: (p) => calls.push(p) }, "/notifications");
  expect(calls).toEqual(["back"]);
});

test("deep links return to a useful screen instead of closing the app", () => {
  const cases = { "/checkout": "/cart", "/address-form": "/addresses", "/notification-settings": "/settings", "/order/123": "/(tabs)/orders", "/aho-plus": "/(tabs)/profile", "/(auth)/verify": "/(auth)/login", "/login": "/(tabs)/home", "/search": "/(tabs)/home" };
  for (const [path, expected] of Object.entries(cases)) {
    const calls: string[] = [];
    goBackSafely({ canGoBack: () => false, back: () => calls.push("back"), replace: (p) => calls.push(p) }, path);
    expect(calls).toEqual([expected]);
    expect(backFallback(path)).toBe(expected);
  }
});

test("completed order back cannot reopen payment or checkout", () => {
  const calls: string[] = [];
  goBackSafely({ canGoBack: () => true, back: () => calls.push("back"), replace: (p) => calls.push(p) }, "/order-success");
  expect(calls).toEqual(["/(tabs)/orders"]);
});