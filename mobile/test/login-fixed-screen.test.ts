import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import { HERO_MIN, LOGIN_FORM_BASE, loginLayout } from "../src/lib/auth-layout";

const screen = readFileSync(`${import.meta.dir}/../app/(auth)/login.tsx`, "utf8");

test("the login screen never scrolls", () => {
  expect(screen).not.toContain("ScrollView");
  expect(screen).toContain("loginLayout");
  expect(screen).toContain("flex: 1");
});

test("hero and form always fit the viewport together", () => {
  for (const h of [480, 560, 640, 720, 800, 915, 1100]) {
    const l = loginLayout(h, 0, 0);
    expect(l.heroHeight + LOGIN_FORM_BASE * l.scale).toBeLessThanOrEqual(h + 1);
    expect(l.heroHeight).toBeGreaterThanOrEqual(HERO_MIN);
  }
});

test("the hero only shows the slogan line when it is tall enough for it", () => {
  expect(loginLayout(915, 0, 0).slogan).toBe(true);
  expect(loginLayout(640, 0, 0).slogan).toBe(false);
  expect(loginLayout(640, 0, 0).heroHeight).toBe(HERO_MIN);
});

test("safe-area insets take room away from the hero, not the form", () => {
  const plain = loginLayout(800, 0, 0);
  const inset = loginLayout(800, 48, 24);
  expect(inset.heroHeight).toBeLessThan(plain.heroHeight);
  expect(inset.scale).toBe(1);
});

test("while typing the hero shrinks and the register block steps aside", () => {
  const l = loginLayout(640, 24, 16, true);
  expect(l.heroHeight).toBeLessThan(HERO_MIN);
  expect(l.showRegister).toBe(false);
  expect(l.slogan).toBe(false);
});
