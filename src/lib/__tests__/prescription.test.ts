import { describe, it, expect } from "vitest";
import { sanitizeItems } from "@/lib/prescription.server";

const catalog = [{ id: "p1", name: "Panadol Extra" }];

describe("prescription matching", () => {
  it("drops product ids that are not in the pharmacy catalogue", () => {
    const r = sanitizeItems([{ name: "Augmentin", dose: "1g", quantity: 1, productId: "fake" }], catalog);
    expect(r[0].productId).toBeNull();
  });
  it("keeps real ids and clamps quantity to 1..10", () => {
    const r = sanitizeItems([{ name: "Panadol", dose: null, quantity: 50, productId: "p1" }], catalog);
    expect(r[0]).toEqual({ name: "Panadol", dose: null, quantity: 10, productId: "p1" });
  });
});
