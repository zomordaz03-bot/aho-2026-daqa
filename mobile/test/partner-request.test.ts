import { expect, test } from "bun:test";
import { PARTNER_REQUEST_URL } from "../src/lib/connection-config";

test("merchant applications go to the official backend inbox", () => {
  expect(PARTNER_REQUEST_URL).toBe("https://www.aho-eg.com/api/public/partner");
});
