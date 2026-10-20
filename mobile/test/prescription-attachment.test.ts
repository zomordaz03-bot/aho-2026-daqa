import { test, expect } from "bun:test";
import { cart } from "../src/lib/cart";
import { prescriptionOrderFields, prescriptionRequestOnly } from "../src/lib/prescription-attachment";

test("photo stays with selected pharmacy, including without medicine lines", () => {
  cart.clearAll();
  cart.attachPrescription({ _id: "pharmacy", name: "صيدلية", deliveryFee: 1000 }, { image: "photo" });
  expect(cart.get().storeId).toBe("pharmacy");
  expect(prescriptionRequestOnly(cart.get().lines.length, cart.get().prescription)).toBe(true);
  cart.add({ _id: "grocery", name: "بقالة", deliveryFee: 500 }, { _id: "p", name: "p", price: 100 } as never);
  expect(cart.get().prescription).toBeUndefined();
  cart.setActive("pharmacy");
  expect(cart.get().prescription?.image).toBe("photo");
  cart.removePrescription();
  expect(cart.getAll().baskets.some((b) => b.storeId === "pharmacy")).toBe(false);
  cart.clearAll();
});
test("uploaded photo id is part of the order", () => {
  expect(prescriptionOrderFields("rx-123")).toEqual({ prescriptionId: "rx-123" });
});
