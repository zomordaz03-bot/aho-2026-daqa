import { expect, test } from "bun:test";
import { onboardingDestination } from "../src/lib/onboarding";

test("first opening keeps the illustrated introduction after the launch video", () => {
  expect(onboardingDestination(false, false)).toBe("/onboarding");
  expect(onboardingDestination(false, true)).toBe("/onboarding");
});

test("a guest who already skipped onboarding goes straight to login", () => {
  expect(onboardingDestination(true, false)).toBe("/(auth)/login");
});

test("a signed-in customer who already finished onboarding goes straight home", () => {
  expect(onboardingDestination(true, true)).toBe("/(tabs)/home");
});

test("a visitor who chose guest mode goes straight home", () => {
  expect(onboardingDestination(true, false, true)).toBe("/(tabs)/home");
  expect(onboardingDestination(false, false, true)).toBe("/onboarding");
});
