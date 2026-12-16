import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const screen = readFileSync(join(import.meta.dir, "../app/complete-phone.tsx"), "utf8");

describe("complete-phone screen can be skipped", () => {
  test("has an X button and a skip button that go home", () => {
    expect(screen).toContain('name="close"');
    expect(screen).toContain('accessibilityLabel="تخطي"');
    expect(screen.match(/onPress=\{goHome\}/g)?.length).toBe(2);
  });
});
