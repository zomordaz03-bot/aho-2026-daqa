import { LegalScreen, type LegalSection } from "@/components/LegalScreen";
import { usePrefs } from "@/lib/prefs";
import { TERMS_URL } from "@/lib/legal";

const SECTIONS: LegalSection[] = [
  {
    ar: {
      h: "قبول الشروط",
      b: "باستخدامك تطبيق AHO بتوافق على الشروط دي. لو مش موافق على أي بند، برجاء عدم استخدام التطبيق.",
    },
    en: {
      h: "Acceptance",
      b: "By using AHO you agree to these terms. If you disagree with any clause, please do not use the app.",
    },
  },
  {
    ar: {
      h: "الحساب",
      b: "الحساب شخصي ومربوط برقم موبايلك. أنت مسؤول عن أي طلب يتم من حسابك، ومسؤول عن الحفاظ على كود التأكيد.",
    },
    en: {
      h: "Your account",
      b: "Accounts are personal and tied to your phone number. You are responsible for any order placed from your account and for keeping your verification code private.",
    },
  },
  {
    ar: {
      h: "الطلبات والأسعار",
      b: "الأسعار معروضة بالجنيه المصري وشاملة الضرائب. المتجر ممكن يرفض الطلب لو صنف خلص أو المتجر قفل، وساعتها بيترد المبلغ بالكامل.",
    },
    en: {
      h: "Orders and pricing",
      b: "Prices are in Egyptian pounds and include taxes. A store may reject an order if an item is out of stock or the store has closed; in that case you are fully refunded.",
    },
  },
  {
    ar: {
      h: "التوصيل",
      b: "أوقات التوصيل تقديرية وبتتأثر بالزحمة والطقس. لازم تكون متاح على رقم الموبايل وقت التوصيل.",
    },
    en: {
      h: "Delivery",
      b: "Delivery times are estimates affected by traffic and weather. You must be reachable on your phone at delivery time.",
    },
  },
  {
    ar: {
      h: "الإلغاء والاسترجاع",
      b: "تقدر تلغي الطلب مجاناً قبل ما المتجر يقبله. بعد التجهيز الإلغاء بيكون بموافقة الدعم. المبالغ المستردة بترجع لمحفظة AHO Pay خلال ٢٤ ساعة أو للبطاقة خلال ٥ إلى ١٤ يوم عمل.",
    },
    en: {
      h: "Cancellation and refunds",
      b: "You can cancel free of charge before the store accepts. After preparation starts, cancellation requires support approval. Refunds land in AHO Pay within 24 hours, or back to your card within 5–14 business days.",
    },
  },
  {
    ar: {
      h: "محفظة AHO Pay",
      b: "رصيد المحفظة يُستخدم داخل التطبيق فقط ولا يمكن سحبه نقداً. الرصيد الترويجي له تاريخ صلاحية موضّح عند إضافته.",
    },
    en: {
      h: "AHO Pay wallet",
      b: "Wallet balance is redeemable inside the app only and cannot be withdrawn as cash. Promotional credit expires on the date shown when it is granted.",
    },
  },
  {
    ar: {
      h: "الاستخدام المقبول",
      b: "ممنوع إساءة استخدام الخدمة أو الكوبونات أو التعامل بشكل مسيء مع الكباتن. مخالفة ده ممكن توقف الحساب.",
    },
    en: {
      h: "Acceptable use",
      b: "Abusing the service, coupons, or riders is prohibited and may result in account suspension.",
    },
  },
  {
    ar: {
      h: "تعديل الشروط",
      b: "ممكن نحدّث الشروط، وهنبلغك داخل التطبيق قبل سريان أي تعديل جوهري.",
    },
    en: {
      h: "Changes to these terms",
      b: "We may update these terms and will notify you in-app before any material change takes effect.",
    },
  },
];

export default function Terms() {
  const { t } = usePrefs();
  return (
    <LegalScreen
      title={t("الشروط والأحكام", "Terms & Conditions")}
      updated={t("يناير ٢٠٢٦", "January 2026")}
      intro={t(
        "الشروط دي بتنظّم استخدامك لتطبيق AHO لطلب الأكل والمنتجات والتوصيل في كل مصر.",
        "These terms govern your use of AHO for ordering food, products, and delivery across Egypt.",
      )}
      sections={SECTIONS}
      officialUrl={TERMS_URL}
    />
  );
}
