import { expect, test } from "bun:test";
import { SUPPORT_PHONE, SUPPORT_CALL_URL, SUPPORT_WHATSAPP_URL } from "../src/lib/support-contact";

test("AHO support uses the official number for display, calls and WhatsApp", () => {
  expect(SUPPORT_PHONE).toBe("01114300074");
  expect(SUPPORT_CALL_URL).toBe("tel:+201114300074");
  expect(SUPPORT_WHATSAPP_URL).toBe("https://wa.me/201114300074");
});