import { describe, expect, it } from "vitest";
import { resolveZones } from "@/lib/zones";
import { zonesGeoJSON } from "@/components/ZoneMap";
import { containsPoint } from "../../../shared/service-coverage";

const manzala = { _id: "z1", nameAr: "المنزلة", polygon: [[31.15, 31.93], [31.15, 31.97], [31.12, 31.97], [31.12, 31.93]] };
const gamaleya = { _id: "z2", nameAr: "الجمالية", lat: 31.18, lng: 31.86, radiusMeters: 3000 };

describe("green delivery areas on the web map", () => {
  it("reads plain [lat, lng] polygon pairs like the app does", () => {
    const [z] = resolveZones([manzala]);
    expect(z?.boundary?.type).toBe("Polygon");
    expect(containsPoint(z!, { lat: 31.135, lng: 31.95 })).toBe(true);
    expect(containsPoint(z!, { lat: 31.2, lng: 31.95 })).toBe(false);
  });

  it("draws polygon and circle areas, skips closed ones", () => {
    const zones = resolveZones([manzala, gamaleya, { _id: "z3", nameAr: "مقفولة", lat: 30, lng: 31, radiusKm: 2, deliverable: false }]);
    const data = zonesGeoJSON(zones);
    expect(data.features.map((f) => f.properties?.["name"])).toEqual(["المنزلة", "الجمالية"]);
  });
});
