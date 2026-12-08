import { expect, test } from "bun:test";
import { isPromotionHome, schedulePromotionClose } from "../../shared/launch-promotion";

test("launch promotion closes automatically at exactly five seconds", () => {
  let closed = false;
  let elapsed = 0;
  let callback = () => {};
  const cancel = schedulePromotionClose(() => { closed = true; }, (fn, delay) => {
    elapsed = delay;
    callback = fn;
    return () => { callback = () => {}; };
  });
  expect(elapsed).toBe(5000);
  expect(closed).toBe(false);
  callback();
  expect(closed).toBe(true);
  cancel();
});

test("manual close or unmount cancels the scheduled dismissal", () => {
  let closed = false;
  let callback = () => {};
  const cancel = schedulePromotionClose(() => { closed = true; }, fn => {
    callback = fn;
    return () => { callback = () => {}; };
  });
  cancel();
  callback();
  expect(closed).toBe(false);
});

test("launch ad waits for Home, never interrupts login, welcome or checkout", () => {
  expect(isPromotionHome("/home")).toBe(true);
  for (const path of ["/", "/onboarding", "/login", "/register", "/checkout", "/store/123"]) {
    expect(isPromotionHome(path)).toBe(false);
  }
});