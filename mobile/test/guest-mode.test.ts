import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (p: string) => readFileSync(join(import.meta.dir, "..", p), "utf8");

describe("guest mode", () => {
  test("login offers browsing as a visitor", () => {
    const login = read("app/(auth)/login.tsx");
    expect(login).toContain("تصفح كزائر");
    expect(login).toContain("storage.set(KEYS.guest, true)");
  });
  test("account-only screens ask a visitor to sign in and come back", () => {
    for (const [file, back] of [["app/checkout.tsx", "/checkout"], ["app/(tabs)/wallet.tsx", "/(tabs)/wallet"], ["app/favorites.tsx", "/favorites"], ["app/addresses.tsx", "/addresses"]]) {
      const src = read(file);
      expect(src).toContain("if (!authed) return <GuestGate");
      expect(src).toContain(`redirect="${back}"`);
    }
  });
});
