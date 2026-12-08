import { expect, test } from "bun:test";
import config from "../app.json";

for (const host of ["aho-eg.com", "www.aho-eg.com"]) {
  test(`Android verifies store sharing links on ${host}`, () => {
    const handlesStoreLink = config.expo.android.intentFilters.some((filter) =>
      filter.autoVerify && filter.action === "VIEW" &&
      filter.category.includes("BROWSABLE") &&
      filter.data.some((entry) => entry.scheme === "https" && entry.host === host),
    );
    expect(handlesStoreLink).toBe(true);
  });

  test(`iPhone associates official store sharing links on ${host}`, () => {
    expect(config.expo.ios.associatedDomains).toContain(`applinks:${host}`);
  });
}