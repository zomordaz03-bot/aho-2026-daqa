import { expect, test } from "bun:test";
import { flattenZones, nearestZone } from "../src/lib/zones";
import { cart, totalCount } from "../src/lib/cart";
import { orderPickupCode, pickupCode } from "../src/lib/fulfillment";

test("grouped areas from the server become real areas with ids (address saving)", () => {
  const zones = flattenZones([
    { governorateId: "dakahlia", governorateAr: "الدقهلية", zones: [{ _id: "z1", nameAr: "المنصورة", lat: 31.04, lng: 31.38 }] },
    { governorateAr: "القاهرة", zones: [{ objectId: "z2", nameAr: "مدينة نصر", lat: 30.05, lng: 31.34 }] },
  ]);
  expect(zones.map((z) => z._id)).toEqual(["z1", "z2"]);
  expect(zones[0].governorateAr).toBe("الدقهلية");
});

test("detected location picks the nearest area", () => {
  const zones = flattenZones([{ _id: "a", nameAr: "المنصورة", lat: 31.04, lng: 31.38 }, { _id: "b", nameAr: "القاهرة", lat: 30.04, lng: 31.24 }]);
  expect(nearestZone(31.0, 31.4, zones)?._id).toBe("a");
});

test("adding from a second store keeps the first store's basket", () => {
  cart.clearAll();
  const p = { _id: "p1", name: "برجر", price: 8500 } as never;
  cart.add({ _id: "s1", name: "مطعم البيت", deliveryFee: 1500 }, p, 1);
  cart.add({ _id: "s2", name: "كافيه الربيع", deliveryFee: 1000 }, p, 2);
  expect(cart.getAll().baskets.length).toBe(2);
  expect(totalCount(cart.getAll())).toBe(3);
  // Finishing one store's order leaves the other basket open for checkout.
  cart.clear();
  expect(cart.get().storeId).toBe("s1");
});

test("server pickup code wins, otherwise the shared derived code", () => {
  expect(orderPickupCode({ _id: "abc", pickupCode: "1234" })).toBe("1234");
  expect(orderPickupCode({ _id: "abc" })).toBe(pickupCode("abc"));
});
