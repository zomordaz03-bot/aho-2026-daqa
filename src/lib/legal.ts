/**
 * Canonical legal destinations for AHO.
 *
 * Legal documents are published once, on the official AHO site, so the app
 * never keeps a second copy that can drift out of date. Anything that points
 * at a legal document must import it from here.
 */
export const OFFICIAL_SITE = "https://www.aho-eg.com";

/** الشروط والأحكام — the single official copy. */
export const TERMS_URL = `${OFFICIAL_SITE}/terms`;

/** سياسة خصوصية العميل. */
export const PRIVACY_URL = `${OFFICIAL_SITE}/privacy/customer`;

/** مركز المساعدة. */
export const SUPPORT_URL = `${OFFICIAL_SITE}/contact/support`;

/** حذف الحساب. */
export const DELETE_ACCOUNT_URL = `${OFFICIAL_SITE}/delete-account`;

export const LEGAL_LINKS = [
  { label: "الشروط والأحكام", url: TERMS_URL },
  { label: "سياسة الخصوصية", url: PRIVACY_URL },
  { label: "مركز المساعدة", url: SUPPORT_URL },
] as const;
