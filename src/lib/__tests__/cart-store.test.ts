import { readFileSync } from "node:fs";
import { describe, expect, it, beforeEach, vi } from "vitest";
import { cartActions, getCartSnapshot } from "../cart";
import type { Product } from "../types";

const sampleProduct: Product = {
  _id: "prod-1",
  name: "تانجو",
  price: 1500,
  category: "مشروبات",
  isAvailable: true,
};

describe("web cart store snapshot immutability", () => {
  beforeEach(() => {
    cartActions.clear();
  });

  it("produces a new snapshot reference on updateQty so useSyncExternalStore re-renders immediately", () => {
    cartActions.addItem("store-1", sampleProduct, 1, [], 0);
    const before = getCartSnapshot();
    expect(before.items[0]?.quantity).toBe(1);

    cartActions.updateQty(0, 2);
    const afterInc = getCartSnapshot();
    expect(Object.is(before, afterInc)).toBe(false);
    expect(afterInc.items[0]?.quantity).toBe(2);

    cartActions.updateQty(0, 1);
    const afterDec = getCartSnapshot();
    expect(Object.is(afterInc, afterDec)).toBe(false);
    expect(afterDec.items[0]?.quantity).toBe(1);
  });

  it("produces a new snapshot reference when adding more of an existing item in the same store", () => {
    cartActions.addItem("store-1", sampleProduct, 1, [], 0);
    const first = getCartSnapshot();

    cartActions.addItem("store-1", sampleProduct, 2, [], 0);
    const second = getCartSnapshot();
    expect(Object.is(first, second)).toBe(false);
    expect(second.items[0]?.quantity).toBe(3);
  });
});

it("web quick add retains the store screen instead of navigating to basket or checkout", () => {
  cartActions.clear();
  const source = readFileSync(new URL("../../routes/_app.store.$id.tsx", import.meta.url), "utf8");
  const callback = source.slice(source.indexOf("  const quickAdd ="), source.indexOf("  const cartTotals ="))
    .replace("(p: Product)", "(p)");
  const nav = vi.fn();
  const create = new Function("cart", "id", "cartActions", "toast", "formatEGP", "nav", "q", "isAhoKiosk", "setOpenProduct", "confirm", callback + "\nreturn quickAdd;");
  const quickAdd = create(getCartSnapshot(), "store-1", cartActions, { success: vi.fn() }, () => "", nav,
    { data: { store: { type: "restaurant" } } }, () => false, vi.fn(), () => true) as (p: Product) => void;
  quickAdd(sampleProduct);
  expect(getCartSnapshot().items[0]?.quantity).toBe(1);
  expect(nav).not.toHaveBeenCalled();
});
