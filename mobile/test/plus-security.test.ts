import { expect, test } from "bun:test";
import { isPlusActive, type PlusSubscription } from "../src/lib/plus";

const subscription: PlusSubscription = {
  plan: "single", cycle: "monthly", status: "active", autoRenew: false,
  pricePiasters: 6900, renewalPricePiasters: 9900, trialEndsAt: null,
  currentPeriodEnd: new Date(Date.now() + 86400000).toISOString(),
};
test("an unpaid subscription never grants customer benefits", () => {
  expect(isPlusActive({ ...subscription, status: "past_due" })).toBe(false);
  expect(isPlusActive({ ...subscription, status: "none" })).toBe(false);
});
test("an expired subscription never grants customer benefits", () => {
  expect(isPlusActive({ ...subscription, currentPeriodEnd: new Date(Date.now() - 86400000).toISOString() })).toBe(false);
  expect(isPlusActive(subscription)).toBe(true);
});