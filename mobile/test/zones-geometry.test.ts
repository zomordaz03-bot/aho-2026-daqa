import { describe, expect, test } from "bun:test";
import { flattenZones } from "../src/lib/zones";
import { coverageError } from "../src/lib/service-coverage";

const ring = [[31.86, 31.23], [31.89, 31.23], [31.89, 31.20], [31.86, 31.20], [31.86, 31.23]];
const raw = [{ governorateAr: "الدقهلية", zones: [{ _id: "g", nameAr: "الجمالية", lat: 31.21, lng: 31.87, radiusMeters: null, geometry: { type: "Polygon", coordinates: [ring] } }] }];

describe("server zone geometry", () => {
  test("reads GeoJSON geometry as the delivery boundary", () => {
    expect(flattenZones(raw)[0]?.boundary?.coordinates[0]).toEqual(ring);
  });
  test("converts radiusMeters to km", () => {
    expect(flattenZones([{ _id: "r", nameAr: "س", lat: 1, lng: 1, radiusMeters: 2500 }])[0]?.radiusKm).toBe(2.5);
  });
});
