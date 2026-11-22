import { afterEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({
  setState: vi.fn(),
  effect: undefined as (() => (() => void) | void) | undefined,
}));

vi.mock("react", () => ({
  useState: () => [undefined, hooks.setState],
  useEffect: (effect: () => (() => void) | void) => { hooks.effect = effect; },
}));

import { useIsMobile } from "./use-mobile";

afterEach(() => {
  vi.unstubAllGlobals();
  hooks.setState.mockClear();
  hooks.effect = undefined;
});

describe("useIsMobile", () => {
  it.each([[767, true], [768, false]])("classifies width %i as mobile=%s", (width, expected) => {
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    const matchMedia = vi.fn(() => ({ addEventListener, removeEventListener }));
    vi.stubGlobal("window", { innerWidth: width, matchMedia });

    expect(useIsMobile()).toBe(false);
    const cleanup = hooks.effect?.();
    expect(matchMedia).toHaveBeenCalledWith("(max-width: 767px)");
    expect(hooks.setState).toHaveBeenCalledWith(expected);
    expect(addEventListener).toHaveBeenCalledWith("change", expect.any(Function));
    if (typeof cleanup !== "function") throw new Error("Missing resize cleanup");
    cleanup();
    expect(removeEventListener).toHaveBeenCalledWith("change", addEventListener.mock.calls[0]?.[1]);
  });

  it("updates the mobile state when the breakpoint changes", () => {
    let listener: (() => void) | undefined;
    const browser = {
      innerWidth: 1024,
      matchMedia: () => ({
        addEventListener: (_event: string, callback: () => void) => { listener = callback; },
        removeEventListener: vi.fn(),
      }),
    };
    vi.stubGlobal("window", browser);
    useIsMobile();
    hooks.effect?.();
    expect(hooks.setState).toHaveBeenLastCalledWith(false);
    browser.innerWidth = 390;
    if (!listener) throw new Error("Resize listener was not registered");
    listener();
    expect(hooks.setState).toHaveBeenLastCalledWith(true);
  });
});