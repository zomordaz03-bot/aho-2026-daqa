import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { MAIN_SECTIONS } from "@/lib/section-artwork";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/categories")({
  head: () => ({
    meta: [
      { title: "الأقسام — AHO" },
      {
        name: "description",
        content: "تصفح كل أقسام AHO: مطاعم، بيتزا، برجر، حلويات، سوبر ماركت وصيدليات في كل مصر.",
      },
      { property: "og:title", content: "الأقسام — AHO" },
      {
        property: "og:description",
        content: "اختر القسم اللي يعجبك واطلب من أقرب متجر ليك في كل مصر.",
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
        {MAIN_SECTIONS.map((c) => (
          <Button asChild variant="ghost" key={c.id} className="h-auto whitespace-normal p-0 hover:bg-transparent">
          <Link
            key={c.id}
            to="/restaurants"
            search={{ q: "", type: c.type, category: "", open: false }}
            className="group flex flex-col items-center gap-2 rounded-lg border border-border bg-card pb-4 shadow-sm transition hover:shadow-lg"
          >
            <img src={c.image} alt="" className="aspect-square w-full rounded-t-lg object-contain" />
            <span className="text-sm font-black text-foreground">{c.name}</span>
            <span className="text-[11px] font-semibold text-muted-foreground">{c.nameEn}</span>
          </Link>
          </Button>
        ))}
      </div>
    </div>
  );
}
