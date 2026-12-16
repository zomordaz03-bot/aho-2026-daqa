import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const page = readFileSync(join(process.cwd(), "src/routes/_app.payment-result.tsx"), "utf8");

describe("payment result page", () => {
  it("does not apply an unclaimed intent", () => {
    expect(page).not.toContain("applyIntent(claimed ?? current)");
    expect(page).toContain("claimed ? await applyIntent(claimed)");
  });
  it("shows a pending state instead of success when confirmation fails", () => {
    expect(page).toContain('setPhase("pending")');
  });
});
