import { expect, test } from "bun:test";
import { mainHomeSearch, notifyHomePress, subscribeHomePress } from "../src/lib/home-navigation";

test("Home clears restaurant/market, category, search and open-only filters", () => {
  for (const type of ["restaurant", "grocery"]) {
    let filters = { q: "طلب", type, category: "burger", open: true };
    const stop = subscribeHomePress(() => { filters = mainHomeSearch(); });
    notifyHomePress();
    expect(filters).toEqual({ q: "", type: "all", category: "", open: false });
    stop();
  }
});

test("Home resets on every tap, including when Home is already selected", () => {
  let resets = 0;
  const stop = subscribeHomePress(() => { resets++; });
  notifyHomePress();
  notifyHomePress();
  expect(resets).toBe(2);
  stop();
  notifyHomePress();
  expect(resets).toBe(2);
});