import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import { addressMapHeight } from "../src/lib/address-layout";

const screen = readFileSync(`${import.meta.dir}/../app/address-form.tsx`, "utf8");

test("the address map stays small enough for the fields below it", () => {
  expect(addressMapHeight(640)).toBe(218);
  expect(addressMapHeight(800)).toBe(272);
  expect(addressMapHeight(1200)).toBe(280);
  expect(addressMapHeight(320)).toBe(200);
  // A third of the screen, never the old near-full-screen map.
  expect(addressMapHeight(800)).toBeLessThan(800 * 0.4);
});

test("the address form uses the compact map and lets the customer type the address", () => {
  expect(screen).toContain("height={mapHeight}");
  expect(screen).toContain("addressMapHeight");
  expect(screen).toContain("onChangeText");
  expect(screen).not.toContain("editable={false}");
});
