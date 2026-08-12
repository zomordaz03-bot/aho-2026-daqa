/**
 * Input validation shared by every form in the app.
 *
 * Each validator returns `null` when the value is fine, or a bilingual
 * message pair the screen renders through `usePrefs().t`.
 */

export type Invalid = { ar: string; en: string } | null;

const EG_PHONE = /^01[0125]\d{8}$/;

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("20")) return `0${digits.slice(2)}`;
  if (digits.startsWith("0")) return digits;
  return digits ? `0${digits}` : "";
}

export function validatePhone(raw: string): Invalid {
  const phone = normalizePhone(raw);
  if (!phone) return { ar: "اكتب رقم الموبايل", en: "Enter your mobile number" };
  if (!EG_PHONE.test(phone))
    return { ar: "رقم مصري غير صحيح (١١ رقم يبدأ بـ 01)", en: "Invalid Egyptian mobile number" };
  return null;
}

export function validateOtp(code: string, length = 4): Invalid {
  const digits = code.replace(/\D/g, "");
  if (digits.length !== length)
    return { ar: `الكود لازم يكون ${length} أرقام`, en: `The code must be ${length} digits` };
  return null;
}

export function validateName(name: string): Invalid {
  const value = name.trim();
  if (value.length < 2) return { ar: "اكتب اسمك كامل", en: "Enter your full name" };
  if (value.length > 60) return { ar: "الاسم طويل أوي", en: "Name is too long" };
  return null;
}

export function validateAddressLine(line: string): Invalid {
  const value = line.trim();
  if (value.length < 5)
    return { ar: "اكتب العنوان بالتفصيل", en: "Enter the address in more detail" };
  if (value.length > 160) return { ar: "العنوان طويل أوي", en: "Address is too long" };
  return null;
}

export function validateCoupon(code: string): Invalid {
  const value = code.trim();
  if (!value) return { ar: "اكتب كود الخصم", en: "Enter a promo code" };
  if (!/^[A-Za-z0-9_-]{3,24}$/.test(value))
    return { ar: "كود غير صالح", en: "That promo code isn't valid" };
  return null;
}

/** Tip is entered in EGP and stored in piasters. */
export function validateTipEgp(raw: string): Invalid {
  const value = Number(raw.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(value) || value <= 0 || value > 500)
    return { ar: "اكتب مبلغ بين ١ و ٥٠٠ جنيه", en: "Enter an amount between 1 and 500 EGP" };
  return null;
}

export function validateRating(stars: number): Invalid {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5)
    return { ar: "اختار تقييم من ١ لـ ٥", en: "Pick a rating from 1 to 5" };
  return null;
}

export function validateComment(text: string, max = 500): Invalid {
  if (text.trim().length > max)
    return { ar: `التعليق أطول من ${max} حرف`, en: `Comment is longer than ${max} characters` };
  return null;
}

export function validateReferralCode(code: string): Invalid {
  const value = code.trim();
  if (!value) return { ar: "اكتب كود الدعوة", en: "Enter the referral code" };
  if (!/^[A-Za-z0-9]{4,16}$/.test(value))
    return { ar: "كود دعوة غير صالح", en: "That referral code isn't valid" };
  return null;
}

export function validateEmail(raw: string, required = false): Invalid {
  const value = raw.trim();
  if (!value) return required ? { ar: "اكتب البريد الإلكتروني", en: "Enter your email" } : null;
  if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value))
    return { ar: "بريد إلكتروني غير صحيح", en: "That email doesn't look right" };
  return null;
}

export function validatePassword(raw: string): Invalid {
  if (raw.length < 6)
    return { ar: "كلمة السر لازم ٦ حروف على الأقل", en: "Password must be at least 6 characters" };
  if (raw.length > 64) return { ar: "كلمة السر طويلة أوي", en: "Password is too long" };
  return null;
}

/** Free-text order notes: optional, but bounded so the API never 400s. */
export function validateNotes(text: string, max = 240): Invalid {
  if (text.trim().length > max)
    return { ar: `الملاحظات أطول من ${max} حرف`, en: `Notes are longer than ${max} characters` };
  return null;
}
