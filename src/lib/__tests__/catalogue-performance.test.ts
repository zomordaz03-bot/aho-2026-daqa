import { afterEach, expect, test, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { findStorePreview, storeQueryOptions } from "../stores";
import { api } from "../api";
import type { Store } from "../types";

vi.mock("../api", () => ({ api: vi.fn(), ApiError: class extends Error {}, getAccessToken: () => null }));
const store: Store = { _id: "speed-store", name: "Store", type: "restaurant", isOpen: true, deliveryFee: 1500 };
afterEach(() => vi.clearAllMocks());

test("preview lookup never treats an order's embedded store as a catalogue", () => {
  const qc = new QueryClient();
  qc.setQueryData(["orders"], [{ store }]);
  expect(findStorePreview(qc, store._id)).toBeUndefined();
  qc.setQueryData(["stores", "zone-a"], [store]);
  expect(findStorePreview(qc, store._id)).toEqual(store);
  expect(qc.getQueryData(["store", store._id])).toBeUndefined();
  qc.clear();
});

test("opening after intent prefetch reuses the complete menu request", async () => {
  vi.mocked(api).mockResolvedValue({ store, menu: {} });
  const qc = new QueryClient();
  const options = storeQueryOptions(store._id);
  await Promise.all([qc.prefetchQuery(options), qc.fetchQuery(options)]);
  await qc.fetchQuery(options);
  expect(api).toHaveBeenCalledTimes(1);
  expect(qc.getQueryData(options.queryKey)).toEqual({ store, menu: {} });
  qc.clear();
});