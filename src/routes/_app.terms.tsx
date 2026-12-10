import { createFileRoute, redirect } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { FileText } from "lucide-react";
import { TERMS_URL } from "@/lib/legal";

/**
 * الشروط والأحكام لها نسخة رسمية واحدة على موقع أهوه.
 * الصفحة دي موجودة علشان الروابط القديمة واللينكات الداخلية ما تنكسرش:
 * بتحوّل العميل فورا على النسخة الرسمية، ولو التحول اتقاطع في WebView
 * بيلاقي الرابط قدامه مكشوف.
 */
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
      { rel: "canonical", href: TERMS_URL },
      { httpEquiv: "refresh", content: `0; url=${TERMS_URL}` },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ href: TERMS_URL });
  },
  component: TermsRedirect,
});

function TermsRedirect() {
  return (
    <div className="pb-10">
      <PageHeader title="الشروط والأحكام" />
      <div className="mx-5 mt-6 rounded-3xl border border-border bg-card p-5 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand)]/10">
          <FileText className="h-6 w-6 text-[var(--brand)]" />
        </span>
        <h1 className="mt-3 text-base font-black">الشروط والأحكام</h1>
        <p className="mt-1 text-xs font-semibold text-muted-foreground">
          بتتفتح دلوقتي على النسخة الرسمية على موقع أهوه.
        </p>
        <a
          href={TERMS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-[var(--brand)] px-4 text-sm font-black text-primary-foreground"
        >
          افتح الشروط والأحكام
        </a>
        <p dir="ltr" className="mt-3 break-all text-[11px] font-bold text-muted-foreground">
          {TERMS_URL}
        </p>
      </div>
    </div>
  );
}
