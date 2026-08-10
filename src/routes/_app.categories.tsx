import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { APP_CATEGORIES } from "@/lib/stores";

export const Route = createFileRoute("/_app/categories")({
  head: () => ({
    meta: [
      { title: "الأقسام — AHO" },
      {
        name: "description",
        content: "تصفح كل أقسام AHO: مطاعم، بيتزا، برجر، حلويات، سوبر ماركت وصيدليات في الدقهلية.",
      },
      { property: "og:title", content: "الأقسام — AHO" },
      {
        property: "og:description",
        content: "اختر القسم اللي يعجبك واطلب من أقرب متجر ليك في الدقهلية.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  return (
    <div className="pb-10">
      <PageHeader title="الأقسام" subtitle="اختر القسم وابدأ الطلب" />
      <div className="grid grid-cols-2 gap-3 px-5 sm:grid-cols-3 lg:grid-cols-4">
        {APP_CATEGORIES.map((c) => (
          <Link
            key={c.id}
            to="/restaurants"
            search={{ q: "", type: c.type, category: c.id, open: false }}
            className="group flex flex-col items-center gap-2 rounded-3xl border border-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-gradient text-3xl shadow-brand">
              {c.emoji}
            </span>
            <span className="text-sm font-black text-foreground">{c.name}</span>
            <span className="text-[11px] font-semibold text-muted-foreground">{c.nameEn}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
