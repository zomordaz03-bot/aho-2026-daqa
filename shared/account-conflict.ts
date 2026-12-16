/**
 * Clear wording when the server refuses because an email or phone already belongs
 * to another account, so the customer (and support) understand what happened.
 */
export const ACCOUNT_CONFLICT_COPY = {
  email: "الإيميل ده مسجّل قبل كده على حساب تاني. ادخل بيه، ولو مش فاكر كلمة المرور استخدم «نسيت كلمة المرور».",
  phone: "رقم الموبايل ده مسجّل قبل كده على حساب تاني. ادخل بالحساب اللي عليه الرقم، أو استخدم رقم تاني.",
} as const;

const EMAIL_CODES = new Set(["EMAIL_EXISTS", "EMAIL_IN_USE", "EMAIL_ALREADY_EXISTS", "EMAIL_TAKEN", "USER_EXISTS"]);
const PHONE_CODES = new Set(["PHONE_EXISTS", "PHONE_IN_USE", "PHONE_ALREADY_EXISTS", "PHONE_TAKEN"]);

export function accountConflictMessage(code: unknown): string | null {
  if (typeof code !== "string") return null;
  if (EMAIL_CODES.has(code)) return ACCOUNT_CONFLICT_COPY.email;
  if (PHONE_CODES.has(code)) return ACCOUNT_CONFLICT_COPY.phone;
  return null;
}
