import { expect, test } from "bun:test";
import { surroundingTiles, visibleTiles } from "../src/lib/tile-math";
test("preloading covers exactly one ring without downloading visible tiles twice", () => {
  const origin = { x: 256 * 10, y: 256 * 10 };
  const visible = visibleTiles(origin, 255, 255, 5);
  expect(visible.map(t => `${t.x}/${t.y}`)).toEqual(["10/10"]);
  const ring = surroundingTiles(origin, 255, 255, 5);
  expect(ring.map(t => `${t.x}/${t.y}`).sort()).toEqual(["9/9", "10/9", "11/9", "9/10", "11/10", "9/11", "10/11", "11/11"].sort());
});
test("preloading never requests a tile beyond the north or south pole", () => {
  const ring = surroundingTiles({ x: 0, y: 0 }, 255, 255, 3);
  expect(ring.length).toBeGreaterThan(0);
  expect(ring.every(t => t.x >= 0 && t.x < 8 && t.y >= 0 && t.y < 8)).toBe(true);
});
