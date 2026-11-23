import { expect, it } from "vitest";
import { isPlusActive, type PlusSubscription } from "../plus";
const subscription: PlusSubscription = {
  plan: "single", cycle: "monthly", status: "active", autoRenew: false,
  pricePiasters: 6900, renewalPricePiasters: 9900, trialEndsAt: null,
  currentPeriodEnd: new Date(Date.now() + 86400000).toISOString(), cancelledAt: null, lastEvent: null,
};
it("unpaid and expired Plus never grant web benefits", () => {
  expect(isPlusActive(subscription)).toBe(true);
  expect(isPlusActive({ ...subscription, status: "past_due" })).toBe(false);
  expect(isPlusActive({ ...subscription, currentPeriodEnd: new Date(Date.now() - 86400000).toISOString() })).toBe(false);
});