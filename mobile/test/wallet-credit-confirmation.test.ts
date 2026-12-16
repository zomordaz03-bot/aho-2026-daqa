import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const wallet = readFileSync(join(import.meta.dir, "../app/(tabs)/wallet.tsx"), "utf8");

describe("wallet top-up confirmation", () => {
  test("waits for the claim before saying the amount was added", () => {
    expect(wallet).not.toContain("claimPayment(ref).catch(() => {});");
    expect(wallet).toContain('await claimPayment(ref).then((r) => r?.status === "claimed")');
  });
  test("shows a pending message when the credit is not confirmed yet", () => {
    expect(wallet).toContain("وجاري إضافته لمحفظتك");
  });
});
