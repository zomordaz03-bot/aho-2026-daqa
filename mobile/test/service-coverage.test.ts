import { expect, test } from "bun:test";
import { addressCoverageError, containsPoint, zoneAtPoint } from "../src/lib/service-coverage";
import { flattenZones } from "../src/lib/zones";
import type { Zone } from "../src/lib/types";
const gamalia: Zone = { _id: "gamalia", nameAr: "الجمالية", deliverable: true, boundary: { type: "Polygon", coordinates: [[[31.85,31.17],[31.88,31.17],[31.88,31.20],[31.85,31.20],[31.85,31.17]]] } };
const manzala: Zone = { _id: "manzala", nameAr: "المنزلة", deliverable: true, lat: 31.1582, lng: 31.936, radiusKm: 1 };
test("only dashboard-open Gamalia and Manzala are selectable; closed Mansoura is excluded", () => {
  expect(flattenZones([gamalia, manzala, { _id: "mansoura", nameAr: "المنصورة", active: false }]).map(z => z.nameAr)).toEqual(["الجمالية", "المنزلة"]);
});
test("open dashboard polygon is green/serviceable and outside is closed", () => {
  expect(zoneAtPoint({lat:31.1822,lng:31.8644}, [gamalia, manzala])?._id).toBe("gamalia");
  expect(zoneAtPoint({lat:31.0409,lng:31.3785}, [gamalia, manzala])).toBeNull();
});
test("manual zone choice never authorises a pin outside its boundary", () => {
  expect(addressCoverageError("gamalia", {lat:31.0409,lng:31.3785}, [gamalia])).not.toBeNull();
  expect(addressCoverageError("gamalia", {lat:31.1822,lng:31.8644}, [gamalia])).toBeNull();
});
test("zones without exact dashboard geometry cannot authorise delivery", () => {
  expect(containsPoint({_id:"x",nameAr:"الجمالية",lat:31.1822,lng:31.8644}, {lat:31.1822,lng:31.8644})).toBe(false);
});
test("closed geometry is not available even when the pin is inside", () => {
  expect(zoneAtPoint({lat:31.1822,lng:31.8644}, [{...gamalia,deliverable:false}])).toBeNull();
});