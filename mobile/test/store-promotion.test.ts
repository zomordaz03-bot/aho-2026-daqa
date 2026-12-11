import { expect, test } from "bun:test";
import { selectStorePromotion } from "../../shared/store-promotion";
const stores = ["a", "b", "c"].map(id => ({ id, name: id, image: `https://media.example/${id}.jpg`, logo: `https://media.example/${id}.png` }));
test("store promotion stays unchanged for two days then rotates", () => {
  const start = Date.parse("2026-12-10T22:00:00Z");
  const first = selectStorePromotion(stores, start);
  expect(first).not.toBeNull();
  expect(selectStorePromotion(stores, start + 48 * 60 * 60 * 1000 - 1)?.id).toBe(first?.id);
  expect(selectStorePromotion(stores, start + 48 * 60 * 60 * 1000)?.id).not.toBe(first?.id);
});
test("store promotion uses the same store regardless of home sorting", () => {
  const now = Date.parse("2026-12-11T10:00:00Z");
  expect(selectStorePromotion([...stores].reverse(), now)?.id).toBe(selectStorePromotion(stores, now)?.id);
});
test("store promotion hides incomplete artwork and never invents a store", () => {
  expect(selectStorePromotion([])).toBeNull();
  expect(selectStorePromotion([{ id: "a", name: "a", image: "https://media.example/a.jpg", logo: "" }])).toBeNull();
  const first = stores[0];
  if (!first) throw new Error("Missing fixture");
  expect(selectStorePromotion([first, first])?.id).toBe("a");
});
