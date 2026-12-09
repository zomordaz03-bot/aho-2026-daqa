import { expect, test } from "bun:test";
import { PLAY_STORE_URL, referralDownloadUrl, referralShareMessage } from "../../shared/app-download";

test("invite link opens the official Play Store listing with the inviter's code", () => {
  const url = referralDownloadUrl("AHOC91E45");
  expect(url.startsWith(PLAY_STORE_URL)).toBe(true);
  expect(new URL(url).searchParams.get("referrer")).toBe("ref=AHOC91E45");
});
test("shared message carries both the download link and the code", () => {
  const msg = referralShareMessage("AHOC91E45", "ar");
  expect(msg).toContain("https://play.google.com/store/apps/details?id=com.mohamedessa.aho");
  expect(msg).toContain("AHOC91E45");
});
