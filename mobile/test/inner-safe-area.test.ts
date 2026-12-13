import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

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

const root = resolve(__dirname, "..");

describe("inner screens keep the bottom safe area", () => {
  for (const file of INNER_SCREENS) {
    it(file, () => {
      const src = readFileSync(resolve(root, file), "utf8");
      expect(src).not.toMatch(/edges=\{\[\]\}/);
      expect(src).toMatch(/edges=\{\["bottom"\]\}/);
    });
  }

  it("settings and about show the real build version", () => {
    for (const file of ["app/settings.tsx", "app/about.tsx"]) {
      const src = readFileSync(resolve(root, file), "utf8");
      expect(src).toContain("Constants.expoConfig?.version");
      expect(src).not.toMatch(/v2\.0\.0|2\.1\.9/);
    }
  });
});
