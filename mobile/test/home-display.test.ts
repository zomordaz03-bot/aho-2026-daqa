import { describe, expect, test } from "bun:test";
import { addressLine, firstName, isTestStore } from "../src/lib/home-display";

describe("home display helpers", () => {
  test("isTestStore hides test/demo stores", () => {
    expect(isTestStore({ name: "مطعم تجريبي" })).toBe(true);
    expect(isTestStore({ name: "Demo Shop" })).toBe(true);
    expect(isTestStore({ name: "بقالة الأمانة", isTest: true })).toBe(true);
    expect(isTestStore({ name: "بقالة الأمانة" })).toBe(false);
  });
  test("firstName takes the first word", () => {
    expect(firstName("Ali Hussen")).toBe("Ali");
    expect(firstName("  ")).toBeNull();
    expect(firstName(null)).toBeNull();
  });
  test("addressLine prefers label then street", () => {
    expect(addressLine({ _id: "1", label: "البيت", line1: "شارع ٩", zoneId: "z" })).toBe("البيت");
    expect(addressLine({ _id: "1", line1: "شارع ٩", zoneId: "z" })).toBe("شارع ٩");
    expect(addressLine(null)).toBeNull();
  });
});
