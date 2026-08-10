import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { PageHeader } from "@/components/PageHeader";
import { StoreCard, StoreGridSkeleton } from "@/components/StoreCard";
import { ErrorState, EmptyState } from "@/components/Skeletons";
import { storesQueryOptions, STORE_TYPES, APP_CATEGORIES } from "@/lib/stores";
import { ApiError } from "@/lib/api";
import { SlidersHorizontal, Store as StoreIcon } from "lucide-react";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  type: fallback(z.string(), "all").default("all"),
  category: fallback(z.string(), "").default(""),
  open: fallback(z.boolean(), false).default(false),
});
type RestaurantsSearch = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/_app/restaurants")({
  head: () => ({
    meta: [
      { title: "المطاعم والمتاجر — AHO" },
      {
        name: "description",
        content:
          "قائمة كل المطاعم والمتاجر المتاحة للتوصيل في محافظة الدقهلية مع التقييمات ووقت التوصيل.",
      },
      { property: "og:title", content: "المطاعم والمتاجر — AHO" },
      {
        property: "og:description",
        content: "اكتشف المطاعم القريبة منك وقارن التقييمات ورسوم التوصيل.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: zodValidator(searchSchema),
  component: RestaurantsPage,
});

function RestaurantsPage() {
  const navigate = useNavigate({ from: "/restaurants" });
  const { q, type, category, open: openOnly } = Route.useSearch();

  const stores = useQuery({
    ...storesQueryOptions({ q, type, category }),
    placeholderData: keepPreviousData,
  });

  const list = (stores.data ?? []).filter((s) => (openOnly ? s.isOpen : true));
  const catName = APP_CATEGORIES.find((c) => c.id === category)?.name;

  const setSearch = (patch: Partial<RestaurantsSearch>) =>
    navigate({ search: (prev: RestaurantsSearch) => ({ ...prev, ...patch }) });

  return (
    <div className="pb-10">
      <PageHeader
        title="المطاعم والمتاجر"
        subtitle={catName ? `قسم ${catName}` : "كل الشركاء المتاحين للتوصيل"}
      />

      <div className="scrollbar-hide mb-3 flex gap-2 overflow-x-auto px-5">
        {STORE_TYPES.map((t) => (
          <button
            key={t.value}
            onClick={() => setSearch({ type: t.value })}
            className={`flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold transition ${
              type === t.value
                ? "bg-brand-gradient text-white shadow-brand"
                : "border border-border bg-card text-foreground"
            }`}
          >
            <span>{t.emoji}</span> {t.label}
          </button>
        ))}
        <button
          onClick={() => setSearch({ open: !openOnly })}
          className={`flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold transition ${
            openOnly
              ? "bg-[var(--brand-accent)] text-white shadow-brand"
              : "border border-border bg-card text-foreground"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> المفتوح فقط
        </button>
      </div>

      {category && (
        <div className="mb-3 px-5">
          <button
            onClick={() => setSearch({ category: "" })}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-bold text-muted-foreground"
          >
            إزالة فلتر «{catName || category}» ✕
          </button>
        </div>
      )}

      <div className="px-5">
        {stores.isLoading && <StoreGridSkeleton />}

        {stores.isError && !stores.isLoading && (
          <ErrorState
            title="تعذر تحميل المتاجر"
            message={stores.error instanceof ApiError ? stores.error.message : undefined}
            retrying={stores.isFetching}
            onRetry={() => stores.refetch()}
          />
        )}

        {!stores.isLoading && !stores.isError && list.length === 0 && (
          <EmptyState
            icon={<StoreIcon className="h-7 w-7 text-[var(--brand)]" />}
            title="مفيش متاجر مطابقة"
            message="جرّب تغيّر القسم أو تشيل الفلاتر."
            action={
              <button
                onClick={() => setSearch({ q: "", type: "all", category: "", open: false })}
                className="rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand"
              >
                إعادة الضبط
              </button>
            }
          />
        )}

        {list.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s) => (
              <StoreCard key={s._id} store={s} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
