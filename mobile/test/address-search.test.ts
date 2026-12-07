import { expect, test } from "bun:test";
import { addressSearchParams, addressSuggestions } from "../../shared/address-search";
import { zoneAtPoint } from "../src/lib/service-coverage";
test("selected search coordinates preserve longitude/latitude order", () => {
  const [result] = addressSuggestions({ features: [{ id: "place.1", place_name: "دمياط", center: [31.8, 31.4] }] });
  expect(result).toEqual({ id: "place.1", label: "دمياط", lat: 31.4, lng: 31.8 });
  expect(addressSearchParams(" دمياط ", { lat: 31.4, lng: 31.8 })).toContain("proximity=31.8%2C31.4");
});
test("a Mapbox search result cannot open an unlisted delivery area", () => {
  const [result] = addressSuggestions({ features: [{ id: "place.1", place_name: "دمياط", center: [31.8, 31.4] }] });
  if (!result) throw new Error("Missing valid suggestion");
  expect(zoneAtPoint(result, [])).toBeNull();
});