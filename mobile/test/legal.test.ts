import { expect, test } from "bun:test";
import { DELETE_ACCOUNT_URL } from "../src/lib/legal";

test("account deletion uses the official AHO account deletion page", () => {
  expect(DELETE_ACCOUNT_URL).toBe("https://www.aho-eg.com/delete-account");
});