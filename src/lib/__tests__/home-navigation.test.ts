import { expect, test } from "vitest";
import { mainHomeSearch } from "../../../shared/home-navigation";

test("Home navigation replaces all filtered search state with the main list", () => {
  for (const type of ["restaurant", "grocery"]) {
    const filtered = { q: "طلب", type, category: "burger", open: true, store: "selected" };
    const next = mainHomeSearch();
    expect(next).not.toEqual(filtered);
    expect(next).toEqual({ q: "", type: "all", category: "", open: false });
    expect(next).not.toHaveProperty("store");
  }
});