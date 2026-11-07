import { afterEach, expect, test } from "bun:test";
import { clearPendingAuth, getPendingAuth } from "../src/lib/otp";
import { prepareRegistration } from "../src/lib/registration";
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; clearPendingAuth(); });
test("created registration survives OTP failure and retry only resends OTP", async () => {
  let created = 0;
  const create = async () => { created++; return {accessToken:"pending",refreshToken:"pending-refresh"}; };
  globalThis.fetch = (async () => { throw new Error("offline"); }) as typeof fetch;
  await expect(prepareRegistration("test@example.com", create)).rejects.toThrow();
  expect(getPendingAuth()?.tokens?.refreshToken).toBe("pending-refresh");
  globalThis.fetch = (async () => new Response(JSON.stringify({ok:true}))) as typeof fetch;
  await prepareRegistration("test@example.com", create);
  expect(created).toBe(1);
});