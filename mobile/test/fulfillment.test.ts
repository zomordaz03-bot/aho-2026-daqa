import { expect, test } from "bun:test";
import { needsDeliveryAddress, pickupCode, pickupReadyMinutes } from "../src/lib/fulfillment";
import { prescriptionRequestOnly } from "../src/lib/prescription-attachment";

test("prescription-only delivery keeps address selection available", () => {
  expect(prescriptionRequestOnly(0, { image: "prescription-photo" })).toBe(true);
  expect(needsDeliveryAddress(false)).toBe(true);
});

test("self pickup does not require a delivery address", () => {
  expect(needsDeliveryAddress(true)).toBe(false);
});

test("pickup is ready in half the delivery time, at least 10 minutes", () => {
  expect(pickupReadyMinutes(40)).toBe(20);
  expect(pickupReadyMinutes(12)).toBe(10);
  expect(pickupReadyMinutes(undefined)).toBe(15);
});

test("pickup code is 4 digits and matches the website for the same order", () => {
  expect(pickupCode("abc")).toBe("6354");
  expect(pickupCode("abc")).toMatch(/^\d{4}$/);
});
