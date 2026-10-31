import { expect, test } from "bun:test";
import { quickItems, quickOrderBlocker } from "../src/lib/quick-order";
import type { Address } from "../src/lib/types";

const address = { _id: "a1", line1: "شارع التحرير 10", zoneId: "z1" } as unknown as Address;

test("quick order sends the same item shape as checkout", () => {
  const items = quickItems([
    { key: "p1:", productId: "p1", name: "مياه", price: 1500, quantity: 2 },
    { key: "p2:كبير", productId: "p2", name: "عصير", price: 3000, quantity: 1, options: ["كبير"] },
  ]);
  expect(items).toEqual([
    { productId: "p1", quantity: 2, selectedOptions: [] },
    { productId: "p2", quantity: 1, selectedOptions: ["كبير"] },
  ]);
});

test("quick order is blocked with an empty basket", () => {
  expect(quickOrderBlocker({ linesCount: 0, address, addressesLoaded: true, hasPrescription: false })).toContain("فاضية");
});

test("quick order is blocked without a saved address", () => {
  expect(quickOrderBlocker({ linesCount: 2, address: null, addressesLoaded: true, hasPrescription: false })).toContain("عنوان");
});

test("quick order never sends a prescription basket", () => {
  expect(quickOrderBlocker({ linesCount: 0, address, addressesLoaded: true, hasPrescription: true })).toContain("الروشتة");
});

test("quick order is ready with items and an address", () => {
  expect(quickOrderBlocker({ linesCount: 3, address, addressesLoaded: true, hasPrescription: false })).toBeNull();
});

test("quick order waits silently while addresses load", () => {
  expect(quickOrderBlocker({ linesCount: 3, address: null, addressesLoaded: false, hasPrescription: false })).toBeNull();
});
