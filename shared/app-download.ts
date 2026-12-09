/** Official customer app store listing; shared by every invite and download link. */
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.mohamedessa.aho";

/** Play Store link that carries the inviter's code so it survives the install. */
export function referralDownloadUrl(code: string): string {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!clean) return PLAY_STORE_URL;
  return `${PLAY_STORE_URL}&referrer=${encodeURIComponent(`ref=${clean}`)}`;
}

/** Ready-to-send invitation text: download link plus the code typed at sign-up. */
export function referralShareMessage(code: string, language: "ar" | "en"): string {
  const url = referralDownloadUrl(code);
  return language === "ar"
    ? `جرّب تطبيق أهو AHO لطلبات البيت 🛵\nحمّله من هنا: ${url}\nواكتب كود الدعوة بتاعي ${code} وهتاخد خصم على أول طلب 🎁`
    : `Try the AHO home-delivery app 🛵\nDownload it here: ${url}\nEnter my invite code ${code} for a discount on your first order 🎁`;
}
