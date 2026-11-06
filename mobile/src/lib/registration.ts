import { ApiError } from "./api";
import { errorMessage } from "./errors";
import { extractTokens, getPendingAuth, sendOtp, setPendingAuth } from "./otp";

/** Keep a successfully created account recoverable if sending its code fails. */
export async function prepareRegistration(email: string, create: () => Promise<unknown>) {
  const pending = getPendingAuth();
  if (pending?.purpose !== "register" || pending.email !== email) {
    const result = await create();
    setPendingAuth({ email, purpose: "register", tokens: extractTokens(result) });
  }
  try {
    await sendOtp(email, "register");
  } catch {
    throw new Error("الحساب اتعمل، لكن مقدرناش نبعت كود التأكيد. اتأكد من النت واضغط إنشاء الحساب تاني لإعادة إرسال الكود، من غير ما تعمل حساب جديد.");
  }
}

export function registrationError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return "البريد الإلكتروني أو رقم الموبايل مستخدم قبل كده. سجّل دخولك أو استخدم نسيت كلمة المرور.";
  }
  return errorMessage(error);
}