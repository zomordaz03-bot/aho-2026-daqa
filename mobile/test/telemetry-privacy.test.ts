import { expect, test } from "bun:test";
import { privateText } from "../src/lib/private-text";
test("telemetry removes bearer, query secrets, contact details and order identifiers", () => {
  const text = privateText("Bearer secret-value https://example.test?token=other-secret alice@example.test 01012345678 /order/private-order");
  for (const secret of ["secret-value", "other-secret", "alice@example.test", "01012345678", "private-order"]) expect(text.includes(secret)).toBe(false);
  expect(text).toContain("[redacted]");
});