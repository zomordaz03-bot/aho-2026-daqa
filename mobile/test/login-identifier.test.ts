import { expect, test } from "bun:test";
import {
  PHONE_LOGIN_ENABLED,
  identifierCopy,
  identifierError,
  loginBody,
  normalizeEgyptMobile,
  parseLoginIdentifier,
  toLatinDigits,
} from "../../shared/login-identifier";

test("phone login is enabled using the published backend contract (U75)", () => {
  expect(PHONE_LOGIN_ENABLED).toBe(true);
  expect(parseLoginIdentifier("01012345678")).toEqual({ kind: "phone", phone: "01012345678" });
  expect(parseLoginIdentifier("01012345678", false)).toBeNull();
  expect(identifierCopy().label).toBe("البريد الإلكتروني أو رقم الموبايل");
});

test("email keeps working exactly as before", () => {
  expect(parseLoginIdentifier(" First@Example.com ")).toEqual({ kind: "email", email: "first@example.com" });
  expect(parseLoginIdentifier("not-an-email@")).toBeNull();
  expect(loginBody({ kind: "email", email: "a@b.co" }, "pw", "mobile")).toEqual({ email: "a@b.co", password: "pw", client: "mobile" });
});

test("every common way of writing an Egyptian mobile becomes 01xxxxxxxxx", () => {
  for (const raw of ["01012345678", "010 1234 5678", "010-1234-5678", "+201012345678", "00201012345678", "201012345678", "1012345678", "٠١٠١٢٣٤٥٦٧٨", "+٢٠١٠١٢٣٤٥٦٧٨"]) {
    expect(normalizeEgyptMobile(raw)).toBe("01012345678");
  }
  expect(normalizeEgyptMobile("01512345678")).toBe("01512345678");
});

test("non-Egyptian, short, long or mixed input is rejected", () => {
  for (const raw of ["01312345678", "0101234567", "010123456789", "+447911123456", "01012abc678", "", "+"]) {
    expect(normalizeEgyptMobile(raw)).toBeNull();
  }
});

test("with phone login on, the body carries only `phone`, never `email`", () => {
  const id = parseLoginIdentifier("+20 101 234 5678", true);
  expect(id).toEqual({ kind: "phone", phone: "01012345678" });
  expect(loginBody(id!, "pw", "web")).toEqual({ phone: "01012345678", password: "pw", client: "web" });
  expect(identifierError(true)).toContain("رقم موبايل");
  expect(identifierCopy(true).label).toBe("البريد الإلكتروني أو رقم الموبايل");
});

test("Arabic digits are converted before any check", () => {
  expect(toLatinDigits("٠١٢٣٤٥٦٧٨٩ ۰۱۲")).toBe("0123456789 012");
});
