import { expect, it } from "vitest";
import { SUPPORT_PHONE, SUPPORT_CALL_URL, SUPPORT_WHATSAPP_URL, SUPPORT_EMAIL, SUPPORT_EMAIL_URL } from "../support-contact";

it("AHO web support uses the official number for display, calls and WhatsApp", () => {
  expect(SUPPORT_PHONE).toBe("01114300074");
  expect(SUPPORT_CALL_URL).toBe("tel:+201114300074");
  expect(SUPPORT_WHATSAPP_URL).toBe("https://wa.me/201114300074");
});

it("AHO web support uses the official email for display and mail links", () => {
  expect(SUPPORT_EMAIL).toBe("support@aho-eg.com");
  expect(SUPPORT_EMAIL_URL).toBe("mailto:support@aho-eg.com");
});