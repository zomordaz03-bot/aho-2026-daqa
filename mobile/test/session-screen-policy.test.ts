import { afterEach, expect, test } from "bun:test";
import { ApiError, auth } from "../src/lib/api";
import { requiresLogin } from "../src/lib/errors";

afterEach(() => auth.clear());

test("a saved login never offers login again for a screen-level 401", () => {
  auth.set({ accessToken: "saved-access", refreshToken: "saved-refresh" });
  expect(requiresLogin(new ApiError("unauthorized", 401))).toBe(false);
});

test("permission and temporary failures never request login", () => {
  for (const status of [0, 403, 429, 500, 503]) {
    expect(requiresLogin(new ApiError("request failed", status), false)).toBe(false);
  }
});

test("missing credentials and a 401 correctly require authentication", () => {
  auth.clear();
  expect(requiresLogin(new ApiError("unauthorized", 401))).toBe(true);
});