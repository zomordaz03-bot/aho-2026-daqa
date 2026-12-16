import { expect, test } from "vitest";
import { ACCOUNT_CONFLICT_COPY, accountConflictMessage } from "../../../shared/account-conflict";
import { ApiError } from "../api";

test("email/phone already on another account get a clear message", () => {
  expect(accountConflictMessage("EMAIL_EXISTS")).toBe(ACCOUNT_CONFLICT_COPY.email);
  expect(accountConflictMessage("PHONE_EXISTS")).toBe(ACCOUNT_CONFLICT_COPY.phone);
  expect(accountConflictMessage("OTHER")).toBeNull();
});

test("ApiError uses it instead of the server's generic text", () => {
  expect(new ApiError("البريد الإلكتروني مسجل بالفعل", 409, "EMAIL_EXISTS").message).toBe(ACCOUNT_CONFLICT_COPY.email);
  expect(new ApiError("خطأ", 400, "VALIDATION").message).toBe("خطأ");
});
