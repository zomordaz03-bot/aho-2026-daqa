import { afterEach, expect, test } from "bun:test";
import { accessExpiresSoon, auth, renewSavedSession } from "../src/lib/api";

const jwt = (exp: number) => `h.${btoa(JSON.stringify({ exp })).replace(/=+$/, "")}.s`;
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; auth.clear(); });

test("fresh login is not rotated on resume, so returning from privacy keeps the session", async () => {
  let calls = 0;
  globalThis.fetch = (async () => { calls++; return new Response("{}", { status: 401 }); }) as unknown as typeof fetch;
  auth.set({ accessToken: jwt(Math.floor(Date.now() / 1000) + 3600), refreshToken: "r" });
  expect(await renewSavedSession()).toBe("ok");
  expect(calls).toBe(0);
  expect(auth.isAuthenticated).toBe(true);
});

test("token expiring within 10 minutes is renewed", () => {
  const now = Date.now();
  expect(accessExpiresSoon(jwt(Math.floor(now / 1000) + 300), now)).toBe(true);
  expect(accessExpiresSoon(jwt(Math.floor(now / 1000) + 3600), now)).toBe(false);
});
