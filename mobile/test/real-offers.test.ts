import { expect, test } from "bun:test";
import { dealsFromProducts, nextDeadline, normalizeOffer } from "../src/lib/flash";
import type { Product } from "../src/lib/types";

const product: Product = { _id: "p1", name: "منتج حقيقي", price: 10_000, category: "عروض", isAvailable: true, image: "https://www.aho-eg.com/product.jpg" };

test("a regular-price product never becomes an invented discount", () => {
  expect(dealsFromProducts("store1", "متجر حقيقي", [product])).toEqual([]);
  expect(normalizeOffer({ _id: "p1", price: 10_000, storeId: "store1" })).toBeNull();
});

test("a server discounted product keeps its exact real prices", () => {
  const [deal] = dealsFromProducts("store1", "متجر حقيقي", [{ ...product, oldPrice: 12_500 } as Product]);
  expect(deal?.price).toBe(10_000);
  expect(deal?.oldPrice).toBe(12_500);
  expect(deal?.discount).toBe(20);
  expect(deal?.storeId).toBe("store1");
});

test("missing stock, sales and end date are never fabricated", () => {
  const deal = normalizeOffer({ _id: "p1", price: 10_000, oldPrice: 12_500, storeId: "store1" });
  expect(deal?.sold).toBe(0);
  expect(deal?.total).toBe(0);
  expect(nextDeadline(undefined, 1_000)).toBeNull();
  expect(nextDeadline("2026-11-29T08:00:00Z", Date.parse("2026-11-29T07:00:00Z"))).toBe(Date.parse("2026-11-29T08:00:00Z"));
});
