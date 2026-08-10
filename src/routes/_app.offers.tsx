import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { StoreCard, StoreGridSkeleton } from "@/components/StoreCard";
import { ErrorState, EmptyState } from "@/components/Skeletons";
import { storesQueryOptions } from "@/lib/stores";
import { flashDealsQueryOptions } from "@/lib/offers";
import { formatEGP } from "@/lib/format";
import { ApiError } from "@/lib/api";
import { Tag, Percent, Ticket, Timer } from "lucide-react";

export const Route = createFileRoute("/_app/offers")({
  head: () => ({
    meta: [
      { title: "العروض والخصومات — AHO" },
      {
        name: "description",
        content: "أقوى عروض وخصومات المطاعم والمتاجر في الدقهلية مع توصيل سريع من AHO.",
      },
      { property: "og:title", content: "العروض والخصومات — AHO" },
      { property: "og:description", content: "خصومات يومية وعروض توصيل مجاني من متاجر AHO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OffersPage,
});

const PROMOS = [
  {
    id: "p1",
    title: "خصم 50 ج.م على أول طلب",
    subtitle: "كود AHO50 — بحد أدنى 150 ج.م",
    icon: Percent,
    gradient: "from-[var(--brand)] to-[oklch(0.62_0.2_260)]",
  },
  {
    id: "p2",
    title: "توصيل مجاني اليوم",
    subtitle: "كود FREEDEL على متاجر المنصورة",
    icon: Ticket,
    gradient: "from-[var(--brand-accent)] to-[oklch(0.72_0.18_45)]",
  },
];

function OffersPage() {
  const stores = useQuery(storesQueryOptions({}));
  const storeIds = (stores.data ?? []).slice(0, 6).map((s) => s._id);
  const deals = useQuery({
    ...flashDealsQueryOptions(storeIds),
    enabled: storeIds.length > 0,
  });

  const list = deals.data ?? [];

  return (
    <div className="pb-10">
      <PageHeader title="العروض" subtitle="خصومات محدودة على متاجرك المفضلة" />

      <div className="space-y-3 px-5">
        {PROMOS.map((p) => {
          const Icon = p.icon;
          return (
            <Link
              key={p.id}
              to="/coupons"
              className={`flex items-center gap-4 rounded-3xl bg-gradient-to-l ${p.gradient} p-4 text-white shadow-brand`}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
                <Icon className="h-6 w-6" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-black">{p.title}</span>
                <span className="block truncate text-[11px] font-semibold text-white/85">
                  {p.subtitle}
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      <section className="mt-7 px-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-black">
          <Timer className="h-4 w-4 text-[var(--brand-accent)]" /> عروض سريعة
        </h2>

        {(stores.isLoading || deals.isLoading) && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-3xl bg-muted" />
            ))}
          </div>
        )}

        {stores.isError && (
          <ErrorState
            title="تعذر تحميل العروض"
            message={stores.error instanceof ApiError ? stores.error.message : undefined}
            retrying={stores.isFetching}
            onRetry={() => stores.refetch()}
          />
        )}

        {!stores.isLoading && !deals.isLoading && !stores.isError && list.length === 0 && (
          <EmptyState
            icon={<Tag className="h-7 w-7 text-[var(--brand)]" />}
            title="مفيش عروض دلوقتي"
            message="تابعنا — بننزل عروض جديدة كل يوم."
          />
        )}

        {list.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((d) => (
              <Link
                key={d.id}
                to="/store/$id"
                params={{ id: d.storeId }}
                search={{ q: "", cat: "", sort: "default", available: false }}
                className="flex items-center gap-3 rounded-3xl border border-border bg-card p-3 shadow-sm transition hover:shadow-lg"
              >
                {d.image && (
                  <img
                    src={d.image}
                    alt={d.title}
                    loading="lazy"
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black">{d.title}</p>
                  <p className="truncate text-[11px] font-semibold text-muted-foreground">
                    {d.storeName}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-sm font-black text-[var(--brand)]">
                      {formatEGP(d.price)}
                    </span>
                    {d.oldPrice > d.price && (
                      <span className="text-[11px] font-semibold text-muted-foreground line-through">
                        {formatEGP(d.oldPrice)}
                      </span>
                    )}
                    {d.discount > 0 && (
                      <span className="rounded-full bg-[var(--brand-accent)]/15 px-2 py-0.5 text-[10px] font-black text-[var(--brand-accent)]">
                        -{d.discount}%
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
