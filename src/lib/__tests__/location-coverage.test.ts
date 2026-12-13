import { expect, test } from "vitest";
import { zoneAtPoint, addressCoverageError } from "../../../shared/service-coverage";
import { resolveZones } from "../zones";

test("web GPS outside a served governorate cannot select or save a nearby substitute", () => {
  const zones = resolveZones([{ governorateAr: "الدقهلية", zones: [{ _id: "g", nameAr: "الجمالية", lat: 31.1822, lng: 31.8644, radiusMeters: 2000 }] }]);
  expect(zoneAtPoint({ lat: 30.0444, lng: 31.2357 }, zones)).toBeNull();
  expect(addressCoverageError("g", { lat: 30.0444, lng: 31.2357 }, zones)).not.toBeNull();
  expect(zoneAtPoint({ lat: 31.1822, lng: 31.8644 }, zones)?._id).toBe("g");
});

test("web preserves official geometry and rejects inactive areas", () => {
  const geometry = { type: "Polygon", coordinates: [[[31.8, 31.1], [31.9, 31.1], [31.9, 31.2], [31.8, 31.2], [31.8, 31.1]]] };
  const zones = resolveZones([{ _id: "g", nameAr: "الجمالية", geometry }, { _id: "closed", nameAr: "مغلقة", active: false }]);
  expect(zones).toHaveLength(1);
  expect(zoneAtPoint({ lat: 31.15, lng: 31.85 }, zones)?._id).toBe("g");
  expect(zoneAtPoint({ lat: 31.3, lng: 31.85 }, zones)).toBeNull();
});