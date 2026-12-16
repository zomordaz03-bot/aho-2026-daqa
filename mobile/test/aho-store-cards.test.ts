import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const cards = readFileSync(join(import.meta.dir, "../src/components/AhoOwnStores.tsx"), "utf8");
const home = readFileSync(join(import.meta.dir, "../app/(tabs)/home.tsx"), "utf8");

describe("AHO Mart / Kiosk cards", () => {
  test("sit in their own row above the section chips, with space under the header", () => {
    const cardsAt = home.indexOf("<AhoOwnStores");
    expect(cardsAt).toBeGreaterThan(-1);
    expect(cardsAt).toBeLessThan(home.indexOf("contentContainerStyle={styles.chips}"));
    expect(cards).toContain("paddingTop: space.lg");
  });
  test("coming-soon cards are not faded; they show a clear pill", () => {
    expect(cards).not.toContain("opacity: 0.55");
    expect(cards).toContain("styles.soon");
  });
});
