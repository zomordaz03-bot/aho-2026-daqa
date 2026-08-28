import { ApiError } from "./api";

export type FriendlyError = { title: string; message: string; retryable: boolean };

const ARABIC = /[\u0600-\u06FF]/;

/** Turns any thrown value into Egyptian-Arabic copy a courier can act on. */
export function describeError(error: unknown): FriendlyError {
  if (error instanceof ApiError) {
    if (error.isNetwork) {
      return {
        title: "مفيش نت",
        message: "الاتصال ضعيف. هنعيد المحاولة أول ما الشبكة ترجع.",
        retryable: true,
      };
    }
    if (error.status === 401) {
      return { title: "الجلسة انتهت", message: "سجّل دخول تاني علشان تكمل شغل.", retryable: false };
    }
    if (error.status === 403) {
      return {
        title: "غير مسموح",
        message: "حسابك مش مصرح له بالإجراء ده. كلّم الإدارة.",
        retryable: false,
      };
    }
    if (error.status === 404) {
      return { title: "مش موجود", message: "الطلب اتسحب أو اتسند لمندوب تاني.", retryable: false };
    }
    if (error.status === 409) {
      return { title: "الطلب اتاخد", message: "مندوب تاني قبل الطلب قبلك.", retryable: false };
    }
    if (error.status === 429) {
      return { title: "استنى شوية", message: "طلبات كتير في وقت قصير. جرّب بعد لحظات.", retryable: true };
    }
    if (error.status >= 500) {
      return { title: "عطل مؤقت", message: "السيرفر مش مستجيب دلوقتي. جرّب تاني.", retryable: true };
    }
    if (ARABIC.test(error.message)) {
      return { title: "في مشكلة", message: error.message, retryable: false };
    }
  }
  return { title: "حصل خطأ", message: "حاول تاني، ولو المشكلة فضلت كلّم الدعم.", retryable: true };
}
