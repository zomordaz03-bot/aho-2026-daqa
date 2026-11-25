import { expect, test } from "bun:test";
import { sortStoresByNearest } from "../src/lib/nearest-stores";

const s = (id: string, lat?: number, lng?: number, zoneId?: string) => ({ _id: id, name: id, lat, lng, zoneId } as any);

test("keeps every store, even outside the customer's area", () => {
  const list = [s("far", 31.2, 32.1, "z2"), s("near", 31.0, 31.9, "z1")];
  expect(sortStoresByNearest(list, { lat: 31.0, lng: 31.9 }, "z1")).toHaveLength(2);
});

test("nearest store is shown first", () => {
  const list = [s("far", 30.0, 31.2), s("near", 31.05, 31.95), s("mid", 31.3, 32.0)];
  expect(sortStoresByNearest(list, { lat: 31.0, lng: 31.9 }).map((x) => x._id)).toEqual(["near", "mid", "far"]);
});

test("stores in the customer's area come before other areas", () => {
  const list = [s("other", 31.0, 31.9, "z2"), s("mine", 31.5, 32.5, "z1")];
  expect(sortStoresByNearest(list, { lat: 31.0, lng: 31.9 }, "z1")[0]!._id).toBe("mine");
});
