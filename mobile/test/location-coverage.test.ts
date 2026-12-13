import { expect, test } from "bun:test";
import { zoneAtPoint, addressCoverageError } from "../src/lib/service-coverage";

const zones = [{ _id: "gamalia", nameAr: "الجمالية", governorateAr: "الدقهلية", lat: 31.1822, lng: 31.8644, radiusKm: 2 }];

test("a customer in another governorate never gets the nearest service area", () => {
  const cairo = { lat: 30.0444, lng: 31.2357 };
  expect(zoneAtPoint(cairo, zones)).toBeNull();
  expect(addressCoverageError("gamalia", cairo, zones)).not.toBeNull();
});

test("GPS selects a service area only inside its actual boundary", () => {
  expect(zoneAtPoint({ lat: 31.1822, lng: 31.8644 }, zones)?._id).toBe("gamalia");
  expect(zoneAtPoint({ lat: 31.1822, lng: 31.8644 }, [{ ...zones[0], radiusKm: undefined }])).toBeNull();
});