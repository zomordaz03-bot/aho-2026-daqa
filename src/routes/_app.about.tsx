import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { Rocket, ShieldCheck, MapPin, Smartphone, FileText, ChevronLeft } from "lucide-react";
import { LEGAL_LINKS } from "@/lib/legal";

export const Route = createFileRoute("/_app/about")({
  head: () => ({
    meta: [
      { title: "حول تطبيق AHO — All Home Orders" },
      {
        name: "description",
        content: "AHO — All Home Orders. Always Here, On-demand. التوصيل داخل مناطق الخدمة المفتوحة فقط.",
      },
      { property: "og:title", content: "حول تطبيق AHO" },
      {
        property: "og:description",
        content: "All Home Orders — Always Here, On-demand. مناطق التوصيل المتاحة بتتحدث حسب التشغيل.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="pb-6">
      <PageHeader title="حول التطبيق" />

      <div className="px-5">
        <div className="rounded-3xl bg-brand-gradient p-6 text-center text-primary-foreground shadow-brand">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-background/20 text-2xl font-black backdrop-blur-sm">
            AHO
          </div>
          <h2 className="mt-3 text-lg font-black">All Home Orders</h2>
          <p className="mt-1 text-xs font-semibold text-primary-foreground/85">
            Always Here, On-demand
          </p>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
          AHO اتعمل عشان يجمعلك كل طلبات البيت في مكان واحد: مطاعم، سوبر ماركت، خضار وفاكهة، صيدليات
          وحلويات. الخدمة الحالية في الجمالية والمنزلة، والتوصيل داخل المناطق المفتوحة فقط.
        </p>

        <div className="mt-5 space-y-2">
          <Feature
            icon={MapPin}
            title="الجمالية والمنزلة"
            desc="التوصيل متاح داخل مناطق الخدمة المفتوحة فقط"
          />
          <Feature icon={Rocket} title="توصيل سريع" desc="متوسط وقت التوصيل من 25 لـ 45 دقيقة" />
          <Feature icon={ShieldCheck} title="دفع آمن" desc="كاش عند الاستلام أو رصيد AHO Pay" />
          <Feature
            icon={Smartphone}
            title="تطبيق خفيف"
            desc="يشتغل على الموبايل والويب من غير تحميل تقيل"
          />
        </div>

        <div className="mt-5 rounded-2xl border border-border bg-card p-4 text-xs font-semibold text-muted-foreground">
          <p>الإصدار 1.0.0</p>
          <p className="mt-1">© {new Date().getFullYear()} AHO — All Home Orders</p>
        </div>

        <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
          <h2 className="border-b border-border px-4 py-3 text-[13px] font-black">
            الوثائق الرسمية
          </h2>
          <ul className="divide-y divide-border">
            {LEGAL_LINKS.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-4 py-3 text-[13px] font-bold hover:bg-muted/60"
                >
                  <FileText className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                  <span className="flex-1">{l.label}</span>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <Link
          to="/install"
          className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-[var(--brand)] text-sm font-black text-primary-foreground"
        >
          ثبّت التطبيق على موبايلك
        </Link>
      </div>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  desc,
}: {
  icon: typeof Rocket;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)]/10 text-[var(--brand)]">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-sm font-extrabold">{title}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
