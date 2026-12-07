import { LegalScreen, type LegalSection } from "@/components/LegalScreen";
import { usePrefs } from "@/lib/prefs";
import { PRIVACY_URL } from "@/lib/legal";

const SECTIONS: LegalSection[] = [
  {
    ar: {
      h: "البيانات اللي بنجمعها",
      b: "رقم الموبايل، الاسم، عناوين التوصيل، وموقع الجهاز وقت الطلب فقط لتحديد العنوان. بنجمع كمان سجل الطلبات ومعاملات محفظة AHO Pay.",
    },
    en: {
      h: "Data we collect",
      b: "Your phone number, name, delivery addresses, and device location only while placing an order to pin your address. We also keep your order history and AHO Pay transactions.",
    },
  },
  {
    ar: {
      h: "ليه بنستخدمها",
      b: "لتنفيذ الطلبات، توصيلها للعنوان الصح، الدعم الفني، ومنع الاحتيال. مش بنستخدم بياناتك لأي غرض تاني من غير إذنك.",
    },
    en: {
      h: "How we use it",
      b: "To fulfil and deliver your orders, provide support, and prevent fraud. We never use your data for anything else without your consent.",
    },
  },
  {
    ar: {
      h: "المشاركة مع أطراف تانية",
      b: "بنشارك الاسم ورقم الموبايل والعنوان مع المتجر والكابتن المسؤول عن طلبك فقط، وبنشارك بيانات الدفع مع بوابة الدفع المعتمدة. مش بنبيع بياناتك لأي حد.",
    },
    en: {
      h: "Sharing with third parties",
      b: "We share your name, phone, and address only with the store and rider handling your order, and payment data with our certified payment gateway. We never sell your data.",
    },
  },
  {
    ar: {
      h: "بيانات الدفع",
      b: "بيانات البطاقة بتتعالج بالكامل عند بوابة الدفع بتشفير 3D Secure، ومش بتتخزن على سيرفراتنا نهائياً.",
    },
    en: {
      h: "Payment data",
      b: "Card details are processed entirely by the payment gateway with 3D Secure encryption and are never stored on our servers.",
    },
  },
  {
    ar: {
      h: "الإشعارات والموقع",
      b: "الإشعارات والوصول للموقع اختياريان تماماً، وتقدر تقفلهم من إعدادات التطبيق أو إعدادات الجهاز في أي وقت.",
    },
    en: {
      h: "Notifications and location",
      b: "Push notifications and location access are optional; you can disable them any time from the app settings or your device settings.",
    },
  },
  {
    ar: {
      h: "مدة الاحتفاظ وحذف الحساب",
      b: "بنحتفظ ببيانات الطلبات للفواتير والضرائب لمدة سنتين. تقدر تطلب حذف حسابك من مركز المساعدة وهيتم خلال ٣٠ يوم.",
    },
    en: {
      h: "Retention and account deletion",
      b: "Order records are kept for two years for invoicing and tax purposes. You can request account deletion from the Help Center; it completes within 30 days.",
    },
  },
  {
    ar: {
      h: "حقوقك",
      b: "لك الحق تطّلع على بياناتك، تصححها، أو تسحب موافقتك. للتواصل: support@aho-eg.com",
    },
    en: {
      h: "Your rights",
      b: "You may access, correct, or withdraw consent for your data at any time. Contact: support@aho-eg.com",
    },
  },
];

export default function Privacy() {
  const { t } = usePrefs();
  return (
    <LegalScreen
      title={t("سياسة الخصوصية", "Privacy Policy")}
      updated={t("يناير ٢٠٢٦", "January 2026")}
      intro={t(
        "خصوصيتك أهم حاجة عندنا. الصفحة دي بتشرح بالظبط أي بيانات بنجمعها من تطبيق AHO وإزاي بنستخدمها.",
        "Your privacy matters. This page explains exactly what data AHO collects and how we use it.",
      )}
      sections={SECTIONS}
      officialUrl={PRIVACY_URL}
    />
  );
}
