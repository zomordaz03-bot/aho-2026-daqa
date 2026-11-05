import { afterAll, beforeEach, expect, mock, test } from "bun:test";

const api = mock(async () => ({ accessToken: "test-access", refreshToken: "test-refresh" }));
// Module mocks leak into sibling suites in the same bun process, so this auth
// stub must behave like the real one (stateful set/clear/isAuthenticated) —
// session suites import the same module and rely on that behavior.
let stored: { accessToken?: string; refreshToken?: string } | null = null;
const save = mock((t: { accessToken?: string; refreshToken?: string }) => { stored = t; });
// Everything the app imports from ./api has to be here: other suites load
// modules (realtime, errors) that read API_URL / ApiError from the same module.
mock.module("../src/lib/api", () => ({
  api,
  auth: {
    set: save,
    get: () => stored,
    clear: () => { stored = null; },
    get isAuthenticated() { return Boolean(stored?.accessToken); },
    subscribe: () => () => {},
  },
  API_URL: "https://aho.test/api",
  ApiError: class ApiError extends Error {},
}));
mock.module("../src/lib/otp", () => ({
  extractTokens: (r: { accessToken?: string; refreshToken?: string }) => r?.accessToken ? r : undefined,
}));
const { passwordLogin } = await import("../src/lib/password-login");

beforeEach(() => { api.mockClear(); save.mockClear(); });
// Module mocks leak into sibling suites in the same bun process — restore the
// real ../src/lib/api so session suites see the genuine auth object.
afterAll(() => mock.restore());

test("first mobile login requests only password login and immediately saves the session", async () => {
  await passwordLogin(" First@Example.com ", "test-password");
  expect(api.mock.calls).toEqual([["/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "first@example.com", password: "test-password", client: "mobile" }),
  }]]);
  expect(save).toHaveBeenCalledWith({ accessToken: "test-access", refreshToken: "test-refresh" });
});

test("repeat mobile login never requests OTP", async () => {
  await passwordLogin("first@example.com", "test-password");
  await passwordLogin("first@example.com", "test-password");
  expect(api.mock.calls.map((call) => call[0])).toEqual(["/auth/login", "/auth/login"]);
  expect(save).toHaveBeenCalledTimes(2);
});