import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { ChevronDown, MessageCircle, Phone, Mail } from "lucide-react";
import { SUPPORT_CALL_URL, SUPPORT_EMAIL_URL, SUPPORT_WHATSAPP_URL } from "@/lib/support-contact";

export const Route = createFileRoute("/_app/help")({
  head: () => ({
    meta: [
      { title: "المساعدة والدعم — AHO" },
      {
        name: "description",
        content: "إجابات الأسئلة الشائعة وطرق التواصل مع فريق دعم AHO لخدمة عملاء كل مصر.",
      },
      { property: "og:title", content: "المساعدة والدعم — AHO" },
      {
        property: "og:description",
        content: "محتاج مساعدة في طلبك؟ فريق AHO موجود على مدار اليوم.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HelpPage,
});

const FAQ = [
  {
    q: "الطلب بياخد قد إيه؟",
    a: "غالبًا من 25 لـ 45 دقيقة حسب المتجر ومنطقتك، والوقت المتوقع بيظهرلك قبل التأكيد.",
  },
  {
    q: "أقدر أعدّل أو ألغي طلبي؟",
    a: "تقدر تلغي الطلب طول ما المتجر لسه ما بدأش التحضير، من صفحة تتبع الطلب.",
  },
  {
    q: "طرق الدفع المتاحة؟",
    a: "الدفع عند الاستلام أو من رصيد AHO Pay، وبنضيف الدفع بالكارت قريب.",
  },
  {
    q: "الكوبون مش شغال، أعمل إيه؟",
    a: "اتأكد إن الطلب موصل للحد الأدنى وإن الكوبون لسه ساري، ولو المشكلة مستمرة كلّم الدعم.",
  },
  {
    q: "وصلني طلب ناقص أو غلط",
    a: "ابعتلنا من «تواصل معنا» خلال 24 ساعة ومعاك رقم الطلب وهنعوّضك فورًا.",
  },
];

function HelpPage() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="pb-6">
      <PageHeader title="احصل على المساعدة" subtitle="إحنا معاك خطوة بخطوة" />

      <div className="px-5">
        <div className="grid grid-cols-3 gap-2">
          <a
            href={SUPPORT_WHATSAPP_URL}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-3 text-center"
          >
            <MessageCircle className="h-5 w-5 text-[var(--brand)]" />
            <span className="text-[11px] font-bold">واتساب</span>
          </a>
          <a
            href={SUPPORT_CALL_URL}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-3 text-center"
          >
            <Phone className="h-5 w-5 text-[var(--brand)]" />
            <span className="text-[11px] font-bold">اتصال</span>
          </a>
          <a
            href={SUPPORT_EMAIL_URL}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-3 text-center"
          >
            <Mail className="h-5 w-5 text-[var(--brand)]" />
            <span className="text-[11px] font-bold">إيميل</span>
          </a>
        </div>

        <h2 className="mb-2 mt-6 text-sm font-extrabold">الأسئلة الشائعة</h2>
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {FAQ.map((f, i) => (
            <div key={f.q}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center gap-2 px-4 py-3.5 text-start"
              >
                <span className="flex-1 text-sm font-bold">{f.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open === i ? "rotate-180" : ""}`}
                />
              </button>
              {open === i && (
                <p className="px-4 pb-4 text-xs leading-relaxed text-muted-foreground">{f.a}</p>
              )}
            </div>
          ))}
        </div>

        <Link
          to="/orders"
          className="mt-5 flex h-12 items-center justify-center rounded-2xl bg-muted text-sm font-black"
        >
          مشكلة في طلب معيّن؟ افتح طلباتك
        </Link>
      </div>
    </div>
  );
}
