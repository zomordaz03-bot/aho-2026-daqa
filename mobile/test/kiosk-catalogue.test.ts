import { expect, test } from "bun:test";
import { isAhoKiosk, kioskGroups } from "../../shared/kiosk-catalogue";

test("AHO kiosk has an isolated identity and leaves other markets unchanged", () => {
  expect(isAhoKiosk({ name: "AHO كشك" })).toBe(true);
  expect(isAhoKiosk({ name: "AHO Kiosk" })).toBe(true);
  expect(isAhoKiosk({ name: "ماركت المدينة" })).toBe(false);
  expect(isAhoKiosk({ name: "AHO كشك آخر" })).toBe(false);
});

test("kiosk groups retain actual product identity, prices and category order", () => {
  const products = [{ _id: "a", category: "snacks", price: 1250 }, { _id: "b", category: "drinks", price: 2300 }, { _id: "c", category: "snacks", price: 1800 }];
  expect(kioskGroups(products)).toEqual([{ name: "snacks", items: [products[0], products[2]] }, { name: "drinks", items: [products[1]] }]);
  expect(kioskGroups([])).toEqual([]);
});