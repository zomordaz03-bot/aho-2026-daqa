import { describe, expect, test } from "bun:test";
import { arrivalWindow, clockTime, deliveredTiming, liveTiming } from "../src/lib/order-timing";

describe("honest delivery timing", () => {
  test("no promise from the server means no on-time or early claim", () => {
    expect(liveTiming(undefined, 20)).toBe("unknown");
    expect(deliveredTiming(undefined, "2026-12-17T20:00:00Z").kind).toBe("unknown");
  });
  test("live ETA against the promise", () => {
    const now = new Date("2026-12-17T19:00:00Z");
    expect(liveTiming("2026-12-17T19:30:00Z", 25, now)).toBe("on_time");
    expect(liveTiming("2026-12-17T19:30:00Z", 40, now)).toBe("late");
  });
  test("delivered early, on time, late", () => {
    expect(deliveredTiming("2026-12-17T20:00:00Z", "2026-12-17T19:48:00Z")).toEqual({ kind: "early", minutes: 12 });
    expect(deliveredTiming("2026-12-17T20:00:00Z", "2026-12-17T20:01:00Z").kind).toBe("on_time");
    expect(deliveredTiming("2026-12-17T20:00:00Z", "2026-12-17T20:15:00Z")).toEqual({ kind: "late", minutes: 15 });
  });
  test("clock window like 9:25م - 9:35م", () => {
    const now = new Date(2026, 11, 17, 21, 10);
    expect(clockTime(new Date(2026, 11, 17, 9, 5))).toBe("9:05ص");
    expect(arrivalWindow(15, now)).toBe("9:25م - 9:35م");
  });
});
