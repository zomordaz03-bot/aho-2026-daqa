import { expect, test } from "bun:test";
import { CANCEL_REASONS } from "../src/lib/cancel-reasons";
import { tr } from "../src/lib/translate-core";

test("cancel reasons stay four distinct options, each translated in English mode", () => {
  const labels = CANCEL_REASONS.map((r) => r.label);
  expect(labels).toHaveLength(4);
  expect(new Set(labels).size).toBe(4);
  for (const r of CANCEL_REASONS) {
    expect(r.icon.length).toBeGreaterThan(0);
    // A reason with no dictionary entry would stay Arabic for English users.
    expect(tr(r.label, "en")).not.toBe(r.label);
  }
});
