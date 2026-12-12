import { afterEach, beforeEach, expect, test } from "bun:test";
import { auth } from "../src/lib/api";
import { passwordLogin } from "../src/lib/password-login";
const originalFetch = globalThis.fetch;
let calls: { path: string; body: unknown }[] = [];
beforeEach(() => {
  calls = [];
  auth.clear();
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({path: new URL(String(input)).pathname, body: JSON.parse(String(init?.body))});
    return new Response(JSON.stringify({data:{accessToken:"test-access",refreshToken:"test-refresh"}}));
  }) as typeof fetch;
});
afterEach(() => {globalThis.fetch = originalFetch; auth.clear();});

test("first mobile login requests only password login and immediately saves the session", async () => {
  await passwordLogin(" First@Example.com ", "test-password");
  expect(calls).toEqual([{path:"/api/auth/login",body:{email:"first@example.com",password:"test-password",client:"mobile"}}]);
  expect(auth.get()).toEqual({ accessToken: "test-access", refreshToken: "test-refresh" });
});

test("repeat mobile login never requests OTP", async () => {
  await passwordLogin("first@example.com", "test-password");
  await passwordLogin("first@example.com", "test-password");
  expect(calls.map(call => call.path)).toEqual(["/api/auth/login", "/api/auth/login"]);
  expect(auth.isAuthenticated).toBe(true);
});

test("mobile phone password login normalizes Arabic digits and never requests OTP", async () => {
  await passwordLogin("+٢٠١٠١٢٣٤٥٦٧٨", "test-password");
  expect(calls).toEqual([{ path: "/api/auth/login", body: { phone: "01012345678", password: "test-password", client: "mobile" } }]);
  expect(auth.isAuthenticated).toBe(true);
});
