import { ApiError, auth } from "./api";

export type FriendlyError = {
  /** Short headline, e.g. "مفيش نت". */
  title: string;
  /** One actionable sentence in Egyptian Arabic. */
  message: string;
  /** Whether retrying makes sense (hides the retry button for 4xx). */
  retryable: boolean;
};

/** A failed screen request is not a logout while credentials remain saved. */
export function requiresLogin(error: unknown, authenticated = auth.isAuthenticated): boolean {
  return error instanceof ApiError && error.status === 401 && !authenticated;
}

/**
 * Turns any thrown value into a message a customer can act on.
 *
 * Backend messages are trusted when they are already Arabic prose; raw
 * status codes, English stack text and network failures get a human copy.
 */
export function describeError(error: unknown): FriendlyError {
  if (error instanceof ApiError) {
    if (error.isNetwork) {
      return {
        title: "مفيش اتصال بالإنترنت",
        message: "اتأكد من الشبكة أو الواي فاي وجرّب تاني.",
        retryable: true,
      };
    }
    switch (error.status) {
      case 403:
        // A customer route answered for a rider/merchant account. The server
        // says so with reason ROLE_MISMATCH, and retrying never fixes it.
        if (error.reason === "ROLE_MISMATCH") {
          return {
            title: "نوع الحساب مش مناسب",
            message: isArabic(error.message)
              ? error.message
              : "الحساب ده مسجل كتاجر أو مندوب، فمش بيشتغل في تطبيق العميل.",
            retryable: false,
          };
        }
        return {
          title: "مش متاح دلوقتي",
          message: isArabic(error.message) ? error.message : "الخدمة دي مش متاحة لحسابك حاليًا.",
          retryable: true,
        };
      case 401:
        // A screen-level 401 while the saved login is still alive is a stale
        // token race, not a dead session — never tell a signed-in customer
        // their session ended (the api layer signs out only on a confirmed death).
        if (auth.isAuthenticated) {
          return {
            title: "مقدرناش نحمّل البيانات",
            message: "اسحب لتحت أو دوس حاول تاني.",
            retryable: true,
          };
        }
        return {
          title: "محتاج تسجّل دخول",
          message: "الجلسة انتهت. سجّل دخولك تاني عشان تكمل.",
          retryable: false,
        };
      case 404:
        return {
          title: "مش لاقيينه",
          message: "العنصر ده مبقاش متاح. جرّب ترجع وتختار حاجة تانية.",
          retryable: false,
        };
      case 408:
        return {
          title: "الطلب أخد وقت طويل",
          message: "الشبكة بطيئة دلوقتي. حاول تاني بعد لحظات.",
          retryable: true,
        };
      case 429:
        return {
          title: "محاولات كتير",
          message: "استنى شوية صغيرة وبعدين حاول تاني.",
          retryable: true,
        };
      default:
        if (error.status >= 500) {
          return {
            title: "في مشكلة عندنا",
            message: "السيرفر مش مستجيب دلوقتي. جرّب تاني كمان شوية.",
            retryable: true,
          };
        }
        return {
          title: "الطلب ماتمّش",
          message: isArabic(error.message) ? error.message : "راجع البيانات وحاول تاني.",
          retryable: false,
        };
    }
  }

  const raw = error instanceof Error ? error.message : "";
  return {
    title: "حصلت مشكلة",
    message: isArabic(raw) ? raw : "حاول تاني، ولو المشكلة فضلت كلّمنا من صفحة المساعدة.",
    retryable: true,
  };
}

/** Cheap heuristic: Arabic backend copy is shown as-is, English is replaced. */
function isArabic(text: string) {
  return /[\u0600-\u06FF]/.test(text || "");
}

/** Short inline copy for form fields and toasts. */
export function errorMessage(error: unknown): string {
  return describeError(error).message;
}
