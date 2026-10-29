import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  DELETE_ACCOUNT_URL,
  LEGAL_LINKS,
  OFFICIAL_SITE,
  PRIVACY_URL,
  SUPPORT_URL,
  TERMS_URL,
} from "../legal";

const ROOT = resolve(__dirname, "../../..");
const read = (rel: string) => readFileSync(resolve(ROOT, rel), "utf8");

describe("official legal links", () => {
  it("points every legal document at its official page on the AHO site", () => {
    expect(OFFICIAL_SITE).toBe("https://www.aho-eg.com");
    expect(TERMS_URL).toBe("https://www.aho-eg.com/terms");
    expect(PRIVACY_URL).toBe("https://www.aho-eg.com/privacy/customer");
    expect(SUPPORT_URL).toBe("https://www.aho-eg.com/contact/support");
    expect(DELETE_ACCOUNT_URL).toBe("https://www.aho-eg.com/delete-account");
    expect(LEGAL_LINKS.map((l) => l.url)).toEqual([TERMS_URL, PRIVACY_URL, SUPPORT_URL]);
  });

  it("sends the in-app terms route to the official copy instead of a second draft", () => {
    const route = read("src/routes/_app.terms.tsx");
    expect(route).toContain("beforeLoad");
    expect(route).toContain("redirect({ href: TERMS_URL })");
    expect(route).toContain('{ rel: "canonical", href: TERMS_URL }');
  });

  it.each([
    "src/routes/_app.profile.tsx",
    "src/routes/_app.settings.tsx",
    "src/routes/_app.aho-plus.tsx",
    "src/routes/_app.about.tsx",
    "mobile/app/about.tsx",
    "mobile/app/terms.tsx",
  ])("links terms from %s through the shared legal module", (file) => {
    const src = read(file);
    expect(src).toContain("@/lib/legal");
    expect(src).not.toMatch(/old-host\.app\/(terms|privacy)/);
  });

  it("keeps the mobile app on the same terms address as the web app", () => {
    const mobileLegal = read("mobile/src/lib/legal.ts");
    expect(mobileLegal).toContain('export const OFFICIAL_SITE = "https://www.aho-eg.com"');
    expect(mobileLegal).toContain("export const TERMS_URL = `${OFFICIAL_SITE}/terms`");
  });
});
