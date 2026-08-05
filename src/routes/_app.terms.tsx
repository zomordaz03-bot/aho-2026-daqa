import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { FileText } from "lucide-react";

export const Route = createFileRoute("/_app/terms")({
  head: () => ({
    meta: [
      { title: "الشروط والأحكام — AHO" },
      {
        name: "description",
        content: "شروط استخدام تطبيق AHO للتوصيل: الطلبات، الدفع، الإلغاء، والاسترجاع.",
      },
      { property: "og:title", content: "الشروط والأحكام — AHO" },
      { property: "og:description", content: "كل قواعد استخدام AHO بوضوح وبساطة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TermsPage,
});

const SECTIONS = [
  {
    title: "استخدام التطبيق",
    body: "التطبيق متاح للأشخاص فوق 18 سنة أو بموافقة ولي الأمر. أنت مسؤول عن دقة بياناتك وعن الحفاظ على سرية كود التحقق الخاص بيك.",
  },
  {
    title: "الطلبات والأسعار",
    body: "كل الأسعار بالجنيه المصري وشاملة قيمة الأصناف. رسوم التوصيل بتتحسب حسب المسافة والمنطقة وبتظهر قبل تأكيد الطلب. المتجر مسؤول عن جودة وتوافر الأصناف.",
  },
  {
    title: "الدفع",
    body: "تقدر تدفع كاش عند الاستلام أو من رصيد AHO Pay. عند الدفع بالمحفظة بيتم حجز المبلغ مؤقتًا لحد تأكيد الطلب، ولو فشل الدفع بيرجع الرصيد تلقائيًا.",
  },
  {
    title: "الإلغاء والاسترجاع",
    body: "تقدر تلغي الطلب قبل ما المتجر يبدأ التحضير من غير أي رسوم. بعد بدء التحضير ممكن يتم خصم جزء من قيمة الطلب. الاسترجاع لرصيد AHO Pay بيتم خلال 24 ساعة.",
  },
  {
    title: "الكوبونات والمكافآت",
    body: "كل كوبون له حد أدنى للطلب وتاريخ انتهاء، ومينفعش يتجمع مع عرض تاني إلا لو مذكور. أي استخدام مخالف بيلغي الكوبون والنقاط.",
  },
  {
    title: "حدود المسؤولية",
    body: "AHO منصة وسيطة بين العميل والمتاجر. بنبذل أقصى مجهود لدقة المعلومات ومواعيد التوصيل، لكن التأخير الناتج عن ظروف خارجة عن إرادتنا مش بيرتب تعويض.",
  },
  {
    title: "تعديل الشروط",
    body: "ممكن نحدّث الشروط دي في أي وقت، وهنبلغك داخل التطبيق. استمرارك في استخدام AHO بعد التحديث معناه موافقتك على النسخة الجديدة.",
  },
];

function TermsPage() {
  return (
    <div className="pb-10">
      <PageHeader title="الشروط والأحكام" subtitle="آخر تحديث: 2026" />

      <div className="px-5">
        <div className="mb-4 flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand)]/10">
            <FileText className="h-5 w-5 text-[var(--brand)]" />
          </span>
          <p className="text-xs font-bold leading-relaxed text-muted-foreground">
            باستخدامك AHO — أول تطبيق توصيل في الدقهلية — أنت موافق على الشروط دي.
          </p>
        </div>

        <ol className="space-y-3">
          {SECTIONS.map((s, i) => (
            <li
              key={s.title}
              className="rounded-3xl border border-border bg-card p-4 shadow-sm"
            >
              <h2 className="mb-1.5 flex items-center gap-2 text-sm font-black">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-gradient text-[11px] font-black text-white">
                  {i + 1}
                </span>
                {s.title}
              </h2>
              <p className="text-[12px] font-semibold leading-relaxed text-muted-foreground">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
