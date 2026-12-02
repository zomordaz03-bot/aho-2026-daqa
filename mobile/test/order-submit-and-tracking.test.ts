import { expect, test } from "bun:test";
import { basketSignature, createOrderSubmitGuard } from "../src/lib/order-submit";
import { shouldSendLocation } from "../../rider/src/lib/location-throttle";

test("second tap while the first order is sending is ignored", () => {
  const g = createOrderSubmitGuard(() => "k");
  expect(g.tryLock()).toBe(true);
  expect(g.tryLock()).toBe(false);
});
test("retrying the same basket reuses the key; a new basket or a placed order gets a new key", () => {
  let n = 0;
  const g = createOrderSubmitGuard(() => `k${++n}`);
  const a = basketSignature("s", [{ productId: "p", quantity: 1 }]);
  expect(g.keyFor(a)).toBe("k1");
  g.unlock();
  expect(g.keyFor(a)).toBe("k1");
  expect(g.keyFor(basketSignature("s", [{ productId: "p", quantity: 2 }]))).toBe("k2");
  g.reset();
  expect(g.keyFor(a)).toBe("k3");
});
test("rider location is sent every 5–10 s or after moving 15 m, never every second", () => {
  const last = { at: 0 };
  expect(shouldSendLocation(null, 0, 0)).toBe(true);
  expect(shouldSendLocation(last, 1_000, 100)).toBe(false);
  expect(shouldSendLocation(last, 5_000, 15)).toBe(true);
  expect(shouldSendLocation(last, 7_000, 5)).toBe(false);
  expect(shouldSendLocation(last, 10_000, 0)).toBe(true);
});
