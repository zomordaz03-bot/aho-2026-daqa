import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(join(import.meta.dir, "../src/lib/maps.ts"), "utf8");

describe("map tiles come from the official server", () => {
  test("signed-in customers use /customer/maps/tiles on the official API", () => {
    expect(source).toContain("${OFFICIAL_API_URL}/customer/maps/tiles/{z}/{x}/{y}@2x?style=${style}");
    expect(source).toContain("/customer/maps/config?style=");
  });
  test("guests keep the public bridge route", () => {
    expect(source).toContain("${MAPS_PROXY_URL}${configCache.get(style).tileTemplate}");
  });
  test("no Mapbox token in the app bundle", () => {
    expect(source).not.toMatch(/pk\.ey|sk\.ey|access_token=/);
  });
});
