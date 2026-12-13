import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

/**
 * Inner stack screens draw their own BrandAppbar (which pads the top inset),
 * so their SafeAreaView must still pad the bottom — otherwise the last button
 * or list row sits under the iPhone home indicator / Android gesture bar.
 */
const INNER_SCREENS = [
  "app/about.tsx",
  "app/addresses.tsx",
  "app/categories.tsx",
  "app/contact.tsx",
  "app/web.tsx",
  "app/coupons.tsx",
  "app/favorites.tsx",
  "app/group-order.tsx",
  "app/notification-settings.tsx",
  "app/notifications.tsx",
  "app/referral.tsx",
  "app/restaurants.tsx",
  "app/review/[id].tsx",
  "app/settings.tsx",
  "app/support.tsx",
  "app/payment.tsx",
  "src/components/LegalScreen.tsx",
];

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("inner screens keep the bottom safe area", () => {
  for (const file of INNER_SCREENS) {
    const src = read(file);
    expect({ file, empty: /edges=\{\[\]\}/.test(src) }).toEqual({ file, empty: false });
    expect({ file, bottom: src.includes('edges={["bottom"]}') }).toEqual({ file, bottom: true });
  }
});

test("settings and about show the real build version", () => {
  for (const file of ["app/settings.tsx", "app/about.tsx"]) {
    const src = read(file);
    expect(src).toContain("Constants.expoConfig?.version");
    expect(/v2\.0\.0|"2\.1\.9"/.test(src)).toBe(false);
  }
});
