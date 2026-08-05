import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Search as SearchIcon, X, Loader2, Clock3, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StoreCard, StoreGridSkeleton } from "@/components/StoreCard";
import { ErrorState, EmptyState } from "@/components/Skeletons";
import { storesQueryOptions, APP_CATEGORIES } from "@/lib/stores";
import { ApiError } from "@/lib/api";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
});
type SearchParams = z.infer<typeof searchSchema>;

const RECENT_KEY = "aho.recent-search.v1";

function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]") as string[];
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/_app/search")({
  head: () => ({
    meta: [
      { title: "البحث — AHO" },
      { name: "description", content: "ابحث عن مطعم أو متجر أو صنف داخل تطبيق AHO للتوصيل في الدقهلية." },
      { property: "og:title", content: "البحث — AHO" },
      { property: "og:description", content: "ابحث بسرعة عن أي متجر أو صنف واطلبه دلوقتي." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: zodValidator(searchSchema),
  component: SearchPage,
});

function SearchPage() {
  const navigate = useNavigate({ from: "/search" });
  const { q } = Route.useSearch();
  const [term, setTerm] = useState(q);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => setRecent(readRecent()), []);
  useEffect(() => setTerm(q), [q]);

  useEffect(() => {
    if (term === q) return;
    const t = setTimeout(() => {
      navigate({ search: (prev: SearchParams) => ({ ...prev, q: term }), replace: true });
    }, 350);
    return () => clearTimeout(t);
  }, [term, q, navigate]);

  useEffect(() => {
    const value = q.trim();
    if (!value) return;
    const t = setTimeout(() => {
      const next = [value, ...readRecent().filter((r) => r !== value)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      setRecent(next);
    }, 1200);
    return () => clearTimeout(t);
  }, [q]);

  const enabled = q.trim().length > 0;
  const results = useQuery({
    ...storesQueryOptions({ q }),
    enabled,
    placeholderData: keepPreviousData,
  });

  const list = results.data ?? [];

  return (
    <div className="pb-10">
      <PageHeader title="البحث" subtitle="ابحث عن متجر أو صنف" />

      <div className="px-5">
        <div className="flex h-12 items-center gap-3 rounded-2xl border border-border bg-card px-4 shadow-sm">
          <SearchIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="مثال: برجر، صيدلية، سوبر ماركت..."
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {results.isFetching && enabled && (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--brand)]" />
          )}
          {term && (
            <button onClick={() => setTerm("")} aria-label="مسح" className="shrink-0">
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {!enabled && (
          <>
            {recent.length > 0 && (
              <section className="mt-6">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-black">عمليات بحث سابقة</h2>
                  <button
                    onClick={() => {
                      localStorage.removeItem(RECENT_KEY);
                      setRecent([]);
                    }}
                    className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> مسح الكل
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recent.map((r) => (
                    <button
                      key={r}
                      onClick={() => setTerm(r)}
                      className="flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold"
                    >
                      <Clock3 className="h-3.5 w-3.5 text-muted-foreground" /> {r}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-6">
              <h2 className="mb-2 text-sm font-black">الأكثر بحثاً</h2>
              <div className="flex flex-wrap gap-2">
                {APP_CATEGORIES.slice(0, 8).map((c) => (
                  <Link
                    key={c.id}
                    to="/restaurants"
                    search={{ q: "", type: c.type, category: c.id, open: false }}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold"
                  >
                    {c.emoji} {c.name}
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}

        {enabled && (
          <div className="mt-5">
            {results.isLoading && <StoreGridSkeleton count={4} />}

            {results.isError && !results.isLoading && (
              <ErrorState
                title="تعذر تنفيذ البحث"
                message={results.error instanceof ApiError ? results.error.message : undefined}
                retrying={results.isFetching}
                onRetry={() => results.refetch()}
              />
            )}

            {!results.isLoading && !results.isError && list.length === 0 && (
              <EmptyState
                icon={<SearchIcon className="h-7 w-7 text-[var(--brand)]" />}
                title={`مفيش نتائج لـ «${q}»`}
                message="جرّب كلمة أقصر أو تصفح الأقسام."
                action={
                  <Link
                    to="/categories"
                    className="rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand"
                  >
                    تصفح الأقسام
                  </Link>
                }
              />
            )}

            {list.length > 0 && (
              <>
                <p className="mb-3 text-xs font-bold text-muted-foreground">
                  {list.length} نتيجة
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((s) => (
                    <StoreCard key={s._id} store={s} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
