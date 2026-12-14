import { expect, test } from "bun:test";
import { governorateFromRegion } from "../src/lib/egypt-governorates";

test("geocoder regions map to the Arabic governorate in any device language", () => {
  const cases: [string, string][] = [
    ["القاهرة", "القاهرة"],
    ["محافظة القاهرة", "القاهرة"],
    ["Cairo Governorate", "القاهرة"],
    ["Cairo", "القاهرة"],
    ["Al Qahirah", "القاهرة"],
    ["Ad Daqahliyah", "الدقهلية"],
    ["Dakahlia Governorate", "الدقهلية"],
    ["Kafr El-Sheikh", "كفر الشيخ"],
    ["Port Said", "بورسعيد"],
    ["Al Bahr al Ahmar", "البحر الأحمر"],
    ["Alexandria", "الإسكندرية"],
    ["Giza", "الجيزة"],
  ];
  for (const [region, expected] of cases) {
    expect({ region, got: governorateFromRegion(region) }).toEqual({ region, got: expected });
  }
});

test("unknown or empty regions never leak raw text", () => {
  for (const region of ["", "   ", "California", "Dubai", undefined, null]) {
    expect(governorateFromRegion(region)).toBeUndefined();
  }
});

test("server zone governorate wins over the geocoder", async () => {
  const source = await Bun.file(new URL("../src/lib/geo.ts", import.meta.url)).text();
  expect(source).toContain("governorateAr: zone?.governorateAr ?? governorateAr");
  expect(source).toContain("governorateFromRegion(place?.region)");
});
