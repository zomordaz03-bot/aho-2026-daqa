import { describe, expect, it } from "vitest";
import { dealsFromStoreMenu, normalizeOffer } from "../offers";
import type { Product, Store } from "../types";

const store = { _id: "store1", name: "متجر حقيقي" } as Store;
const product: Product = { _id: "p1", name: "منتج حقيقي", price: 10_000, category: "عروض", isAvailable: true };

describe("real customer offers", () => {
  it("does not turn a regular-price product into a discount", () => {
    expect(dealsFromStoreMenu(store, { عروض: [product] })).toEqual([]);
    expect(normalizeOffer({ _id: "p1", price: 10_000, storeId: "store1" })).toBeNull();
  });

  it("preserves the exact server prices and does not invent stock", () => {
    const [deal] = dealsFromStoreMenu(store, { عروض: [{ ...product, oldPrice: 12_500 } as Product] });
    expect(deal?.price).toBe(10_000);
    expect(deal?.oldPrice).toBe(12_500);
    expect(deal?.discount).toBe(20);
    expect(deal?.sold).toBe(0);
    expect(deal?.total).toBe(0);
  });
});
