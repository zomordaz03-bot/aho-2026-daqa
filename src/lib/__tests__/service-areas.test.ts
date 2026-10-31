import { expect, test } from "vitest";
import { resolveZones, serviceZoneGroups } from "../zones";

test("server subset never expands to the local national catalogue", () => {
  const zones = resolveZones([{ governorateAr: "الدقهلية", zones: [{ _id: "gamalia", nameAr: "الجمالية" }, { _id: "manzala", nameAr: "المنزلة" }] }]);
  expect(zones.map((z) => z.nameAr)).toEqual(["الجمالية", "المنزلة"]);
  expect(serviceZoneGroups(zones).map((g) => g.nameAr)).toEqual(["الدقهلية"]);
});

test("new service region introduces only its own governorate and areas", () => {
  const zones = resolveZones({ items: [{ governorateAr: "دمياط", zones: [{ _id: "new-damietta", nameAr: "دمياط الجديدة" }] }] });
  expect(serviceZoneGroups(zones)).toEqual([{ nameAr: "دمياط", zones: [expect.objectContaining({ _id: "new-damietta", nameAr: "دمياط الجديدة" })] }]);
});

test("missing or empty server areas have no local fallback", () => {
  expect(resolveZones()).toEqual([]);
  expect(resolveZones([])).toEqual([]);
});

test("unavailable areas are excluded", () => {
  expect(resolveZones([{ _id: "closed", nameAr: "مدينة نصر", deliverable: false }])).toEqual([]);
});