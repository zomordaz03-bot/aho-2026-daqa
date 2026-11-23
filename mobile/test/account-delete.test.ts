import { afterEach, expect, test } from "bun:test";
import { auth } from "../src/lib/api";
import { deleteAccountWithPassword } from "../src/lib/account-delete";
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; auth.clear(); });
const session = () => auth.set({ accessToken: `e30.${btoa(JSON.stringify({ sub: "alice", exp: 9999999999 }))}.sig` });
test("wrong password never sends an account deletion", async () => {
  session();
  let deletions = 0;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    if (init?.method === "DELETE") deletions++;
    return String(url).endsWith("/auth/login") ? new Response(JSON.stringify({ error: "wrong password" }), { status: 401 }) : new Response(JSON.stringify({ data: { _id: "alice", email: "alice@example.test" } }));
  }) as typeof fetch;
  await expect(deleteAccountWithPassword("wrong")).rejects.toThrow();
  expect(deletions).toBe(0);
});
test("fresh proof must belong to the original account", async () => {
  session();
  let calls = 0;
  let deletions = 0;
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    if (init?.method === "DELETE") deletions++;
    const data = ++calls === 1 ? { _id: "alice", email: "alice@example.test" } : calls === 2 ? { accessToken: "fresh-proof" } : { _id: "bob" };
    return new Response(JSON.stringify({ data }));
  }) as typeof fetch;
  await expect(deleteAccountWithPassword("a-password")).rejects.toThrow();
  expect(deletions).toBe(0);
});