import { expect, test } from "bun:test";
import { serviceGovernorates } from "../src/lib/egypt-governorates";
import { flattenZones } from "../src/lib/zones";

const opened = [{ governorateAr: "الدقهلية", zones: [{ _id: "gamalia", nameAr: "الجمالية" }, { _id: "manzala", nameAr: "المنزلة" }] }];

test("only opened areas and their governorate appear, not all Egyptian governorates", () => {
  const zones = flattenZones(opened);
  expect(zones.map((z) => z.nameAr)).toEqual(["الجمالية", "المنزلة"]);
  expect(serviceGovernorates(zones).map((g) => g.nameAr)).toEqual(["الدقهلية"]);
});

test("opening New Damietta adds only that area and its governorate", () => {
  const zones = flattenZones([...opened, { governorateAr: "دمياط", zones: [{ _id: "new-damietta", nameAr: "دمياط الجديدة" }] }]);
  expect(zones.map((z) => z.nameAr)).toEqual(["الجمالية", "المنزلة", "دمياط الجديدة"]);
  expect(serviceGovernorates(zones).map((g) => g.nameAr)).toEqual(["الدقهلية", "دمياط"]);
});

test("empty service response invents no governorates", () => {
  expect(serviceGovernorates(flattenZones([]))).toEqual([]);
});

test("explicitly unavailable areas cannot introduce a governorate", () => {
  const zones = flattenZones([{ governorateAr: "القاهرة", zones: [{ _id: "closed", nameAr: "مدينة نصر", deliverable: false }] }]);
  expect(zones).toEqual([]);
  expect(serviceGovernorates(zones)).toEqual([]);
});