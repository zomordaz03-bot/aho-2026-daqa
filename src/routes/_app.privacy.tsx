import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/_app/privacy")({
  head: () => ({
    meta: [
      { title: "سياسة الخصوصية — AHO" },
      {
        name: "description",
        content: "كيف بنجمع بياناتك ونستخدمها ونحميها في تطبيق AHO للتوصيل في كل مصر.",
      },
      { property: "og:title", content: "سياسة الخصوصية — AHO" },
      { property: "og:description", content: "بياناتك في أمان — اعرف إزاي بنتعامل معها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrivacyPage,
});

const SECTIONS = [
  {
    title: "البيانات اللي بنجمعها",
    body: "اسمك، بريدك الإلكتروني، رقم موبايلك، وعناوين التوصيل اللي بتضيفها، بالإضافة لتفاصيل طلباتك ومعاملات AHO Pay. مش بنطلب أي بيانات بطاقة بنكية داخل التطبيق.",
  },
  {
    title: "ليه بنستخدمها",
    body: "عشان نوصّل طلبك للعنوان الصح، نتابع حالة الطلب، نطبّق الكوبونات والمكافآت، ونبعتلك إشعارات بحالة الدفع أو التوصيل.",
  },
  {
    title: "مشاركة البيانات",
    body: "بنشارك الحد الأدنى من البيانات مع المتجر ومندوب التوصيل (الاسم، رقم الموبايل، العنوان) عشان الطلب يتنفّذ. مش بنبيع بياناتك لأي طرف تالت.",
  },
  {
    title: "الاحتفاظ بالبيانات",
    body: "بنحتفظ ببيانات الطلبات للمدة اللازمة للدعم والمحاسبة. تقدر تطلب حذف حسابك من صفحة «حسابي» وهيتم حذف بياناتك الشخصية.",
  },
  {
    title: "الأمان",
    body: "الاتصال بالتطبيق مشفّر، والدخول بيتم بالإيميل وكلمة المرور. كود التحقق بيُستخدم لإنشاء الحساب أو استعادة كلمة المرور فقط، مش لتسجيل الدخول. متشاركش كلمة المرور أو كود التحقق مع أي حد.",
  },
  {
    title: "حقوقك",
    body: "تقدر تعدّل بياناتك، توقف الإشعارات من الإعدادات، أو تطلب نسخة من بياناتك أو حذفها عن طريق الدعم داخل التطبيق.",
  },
];

function PrivacyPage() {
  return (
    <div className="pb-10">
      <PageHeader title="سياسة الخصوصية" subtitle="آخر تحديث: 2026" />

      <div className="px-5">
        <div className="mb-4 flex items-center gap-3 rounded-3xl bg-brand-gradient p-4 text-white shadow-brand">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <p className="text-xs font-bold leading-relaxed">
            خصوصيتك مسؤوليتنا — بنجمع أقل بيانات ممكنة عشان نوصّلك طلبك بأمان.
          </p>
        </div>

        <div className="space-y-3">
          {SECTIONS.map((s) => (
            <section
              key={s.title}
              className="rounded-3xl border border-border bg-card p-4 shadow-sm"
            >
              <h2 className="mb-1.5 text-sm font-black">{s.title}</h2>
              <p className="text-[12px] font-semibold leading-relaxed text-muted-foreground">
                {s.body}
              </p>
            </section>
          ))}
        </div>

        <p className="mt-5 text-center text-[11px] font-semibold text-muted-foreground">
          لأي استفسار عن الخصوصية تواصل معنا من صفحة المساعدة.
        </p>
      </div>
    </div>
  );
}
