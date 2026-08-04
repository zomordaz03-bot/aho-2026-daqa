import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api, ApiError, getAccessToken } from "@/lib/api";
import { useMe } from "@/lib/auth";
import type { Store, Zone, Address } from "@/lib/types";

import { AhoLogo } from "@/components/AhoLogo";
import {
  MapPin,
  Search,
  ChevronDown,
  Bell,
  Star,
  Clock,
  Bike,
  Store as StoreIcon,
  ChevronLeft,
  X,
  Loader2,
  ShoppingBag,
  SlidersHorizontal,
  Heart,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { formatEGP } from "@/lib/format";
import {
  StoreCardSkeleton,
  StoreCardCompactSkeleton,
  ErrorState,
  EmptyState,
} from "@/components/Skeletons";
import { StoreDetailsSheet } from "@/components/StoreDetailsSheet";
import { StoreAdPopup } from "@/components/StoreAdPopup";
import { FlashSale } from "@/components/FlashSale";
import { NotifyPermissionPrompt } from "@/components/NotifyPermissionPrompt";
import { useCart, cartCount } from "@/lib/cart";
import { storeCoverUrl, storeLogoUrl } from "@/lib/images";

type HomeSearch = { q: string; type: string; category: string; open: boolean; store?: string };

export const Route = createFileRoute("/_app/home")({
  head: () => ({
    meta: [
      { title: "AHO — أول تطبيق طلبات وتوصيل في الدقهلية" },
      { name: "description", content: "اطلب من المطاعم والسوبر ماركت والصيدليات في 19 مركز بالدقهلية مع توصيل سريع." },
      { property: "og:title", content: "AHO — أول تطبيق طلبات وتوصيل في الدقهلية" },
      { property: "og:description", content: "اطلب من المطاعم والسوبر ماركت والصيدليات في 19 مركز بالدقهلية مع توصيل سريع." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    q: typeof search.q === "string" ? search.q : "",
    type: typeof search.type === "string" ? search.type : "all",
    category: typeof search.category === "string" ? search.category : "",
    open: search.open === true || search.open === "true",
    store: typeof search.store === "string" && search.store ? search.store : undefined,
  }),
  component: HomePage,
});



const TYPE_OPTIONS: { value: string; label: string; emoji: string }[] = [
  { value: "all", label: "الكل", emoji: "✨" },
  { value: "restaurant", label: "مطاعم", emoji: "🍽️" },
  { value: "grocery", label: "بقالة", emoji: "🛒" },
  { value: "pharmacy", label: "صيدلية", emoji: "💊" },
  { value: "bakery", label: "مخبز", emoji: "🥖" },
  { value: "coffee", label: "كافيه", emoji: "☕" },
  { value: "other", label: "أخرى", emoji: "🏬" },
];

const CATEGORIES = [
  { id: "burger", name: "برجر", emoji: "🍔" },
  { id: "pizza", name: "بيتزا", emoji: "🍕" },
  { id: "chicken", name: "دجاج", emoji: "🍗" },
  { id: "grill", name: "مشويات", emoji: "🥩" },
  { id: "sweets", name: "حلويات", emoji: "🍰" },
  { id: "coffee", name: "قهوة", emoji: "☕" },
  { id: "juice", name: "عصائر", emoji: "🥤" },
  { id: "healthy", name: "صحي", emoji: "🥗" },
];


const BANNERS = [
  {
    id: "b1",
    title: "خصم 50% على أول طلب",
    subtitle: "استخدم كود AHO50 عند الدفع",
    cta: "اطلب الآن",
    gradient: "from-[var(--brand)] to-[oklch(0.62_0.2_260)]",
    emoji: "🎉",
  },
  {
    id: "b2",
    title: "توصيل مجاني اليوم",
    subtitle: "على جميع المطاعم القريبة منك",
    cta: "استكشف",
    gradient: "from-[var(--brand-accent)] to-[oklch(0.72_0.18_45)]",
    emoji: "🚀",
  },
];

function HomePage() {
  const { data: me } = useMe();
  const cart = useCart();
  const cartItemsCount = cartCount(cart.items);
  const navigate = useNavigate({ from: "/home" });
  const { q, type, category, open: openOnly, store: selectedId } = Route.useSearch();

  const [term, setTerm] = useState(q);
  const openStore = (s: Store) =>
    navigate({ search: (prev: HomeSearch) => ({ ...prev, store: s._id }) });
  const closeStore = () =>
    navigate({ search: (prev: HomeSearch) => ({ ...prev, store: undefined }), replace: true });


  // keep local input in sync when URL changes externally
  useEffect(() => {
    setTerm(q);
  }, [q]);

  // debounce -> URL
  useEffect(() => {
    if (term === q) return;
    const t = setTimeout(() => {
      navigate({ search: (prev: HomeSearch) => ({ ...prev, q: term }), replace: true });
    }, 350);
    return () => clearTimeout(t);
  }, [term, q, navigate]);

  const setType = (value: string) =>
    navigate({ search: (prev: HomeSearch) => ({ ...prev, type: value }) });
  const setCategory = (value: string) =>
    navigate({ search: (prev: HomeSearch) => ({ ...prev, category: value }) });
  const toggleOpen = () =>
    navigate({ search: (prev: HomeSearch) => ({ ...prev, open: !prev.open }) });
  const clearFilters = () => {
    setTerm("");
    navigate({ search: { q: "", type: "all", category: "", open: false } });
  };


  const defaultAddr: Address | undefined =
    me?.addresses?.find((a) => a.isDefault) || me?.addresses?.[0];
  const zoneId =
    defaultAddr && typeof defaultAddr.zoneId === "object"
      ? (defaultAddr.zoneId as Zone)._id
      : (defaultAddr?.zoneId as string | undefined);
  const zoneName =
    defaultAddr && typeof defaultAddr.zoneId === "object"
      ? (defaultAddr.zoneId as Zone).nameAr
      : undefined;

  const categoryName = CATEGORIES.find((c) => c.id === category)?.name;

  const stores = useQuery({
    queryKey: ["stores", zoneId, type, q, category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (zoneId) params.set("zoneId", zoneId);
      if (type !== "all") params.set("type", type);
      if (q.trim()) params.set("q", q.trim());
      if (category) params.set("category", category);

      const res = await fetch(`/api/customer/stores?${params}`, {
        headers: {
          Accept: "application/json",
          ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
        },
      });
      const body = (await res.json()) as {
        ok: boolean;
        error?: string;
        message?: string;
        data?: { total: number; items: Store[]; page: number; limit: number };
        details?: Record<string, string[]>;
      };
      if (!res.ok || !body.ok) {
        throw new ApiError(
          body.message || body.error || "فشل تحميل المتاجر",
          res.status
        );
      }
      return body.data!;
    },
    placeholderData: keepPreviousData,
  });

  // المتجر المحدد مشتق من الرابط ?store=id عشان يكون قابل للمشاركة والفتح المباشر
  const fromList = (stores.data?.items || []).find((s) => s._id === selectedId) || null;
  const detail = useQuery({
    queryKey: ["store", selectedId],
    queryFn: () => api<{ store: Store }>(`/customer/stores/${selectedId}`),
    enabled: !!selectedId && !fromList,
    staleTime: 5 * 60 * 1000,
  });
  const selected: Store | null = fromList ?? detail.data?.store ?? null;



  // Client-side fallback in case the backend ignores q/category params
  const filtered = useMemo(() => {
    let list = stores.data?.items || [];
    const needles = [q.trim(), categoryName].filter(Boolean) as string[];
    for (const s of needles) {
      const next = list.filter(
        (st) => st.name.includes(s) || st.description?.includes(s)
      );
      // only apply if the server didn't already narrow it to nothing
      if (next.length !== list.length) list = next;
    }
    if (openOnly) list = list.filter((st) => st.isOpen);
    return list;
  }, [stores.data, q, categoryName, openOnly]);


  const activeFilter = q.trim().length > 0 || type !== "all" || !!category || openOnly;
  const featured = filtered.slice(0, 5);
  const showSkeleton = stores.isLoading || (stores.isPending && !stores.data);
  const searching = stores.isFetching && !showSkeleton;

  return (
    <div className="mx-auto w-full max-w-6xl pb-20">
      {/* App bar */}
      <header className="sticky top-0 z-30 bg-background/85 backdrop-blur-xl">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 pt-4 pb-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0 rounded-2xl bg-white p-1.5 shadow-brand">
              <AhoLogo size={40} minSize={28} showText={false} />
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                <MapPin className="h-3 w-3 shrink-0 text-[var(--brand-accent)]" /> التوصيل إلى
              </p>
              <Link
                to="/profile"
                className="flex items-center gap-1 truncate text-sm font-bold text-foreground"
              >
                {zoneName || (defaultAddr ? "عنوان محفوظ" : "أضف عنوان")}
                <ChevronDown className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/wallet"
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-card shadow-sm border border-border"
              aria-label="المحفظة"
            >
              <Wallet className="h-5 w-5" />
            </Link>
            <Link
              to="/cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-card shadow-sm border border-border"
              aria-label="السلة"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartItemsCount > 0 && (
                <span className="absolute -top-1 -end-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--brand-accent)] px-1 text-[10px] font-black text-white shadow">
                  {cartItemsCount}
                </span>
              )}
            </Link>
            <Link
              to="/profile"
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-card shadow-sm border border-border"
              aria-label="الإشعارات"
            >
              <Bell className="h-5 w-5" />
            </Link>
          </div>
        </div>

        {/* Search */}
        <div className="mx-4 mb-3 flex h-12 items-center gap-3 rounded-2xl border border-border bg-card px-4 shadow-sm">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="ابحث عن متجر أو قسم..."
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {searching && <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" />}
          {term && !searching && (
            <button
              onClick={() => setTerm("")}
              aria-label="مسح"
              className="text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="scrollbar-hide flex gap-2 overflow-x-auto px-4 pb-3">
          {TYPE_OPTIONS.map((t) => {
            const active = type === t.value;
            return (
              <button
                key={t.value}
                onClick={() => setType(t.value)}
                className={`flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-brand-gradient text-white shadow-brand"
                    : "bg-card text-foreground border border-border"
                }`}
              >
                <span>{t.emoji}</span> {t.label}
              </button>
            );
          })}
          <button
            onClick={toggleOpen}
            className={`flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold transition ${
              openOnly
                ? "bg-[var(--brand-accent)] text-white shadow-brand"
                : "bg-card text-foreground border border-border"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> المفتوح فقط
          </button>
        </div>
      </header>


      {/* Active filters bar */}
      {activeFilter && (
        <div className="flex flex-wrap items-center gap-2 px-4 pb-1 pt-1">
          {q.trim() && (
            <FilterPill label={`بحث: ${q.trim()}`} onRemove={() => setTerm("")} />
          )}
          {type !== "all" && (
            <FilterPill
              label={TYPE_OPTIONS.find((t) => t.value === type)?.label || type}
              onRemove={() => setType("all")}
            />
          )}
          {category && (
            <FilterPill label={categoryName || category} onRemove={() => setCategory("")} />
          )}
          <button
            onClick={clearFilters}
            className="text-[11px] font-bold text-[var(--brand)] underline"
          >
            مسح الكل
          </button>
        </div>
      )}

      {/* Greeting */}
      {!activeFilter && (
        <div className="px-5 pt-2">
          <h1 className="text-xl font-black text-foreground">
            أهلاً {me?.name || "بيك"} 👋
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            إيه اللي تحب تطلبه دلوقتي؟
          </p>
        </div>
      )}

      {/* Hero carousel: عروض + متاجر */}
      {!activeFilter && <HeroCarousel stores={featured} onOpenStore={openStore} />}

      {/* فلاش سيل */}
      {!activeFilter && <FlashSale stores={featured.length ? featured : filtered} />}

      {/* إعلانات المتاجر المنبثقة */}
      <StoreAdPopup stores={filtered} onOpenStore={openStore} />

      {/* إذن الإشعارات */}
      <NotifyPermissionPrompt />




      {/* Categories */}
      <Section title="ماذا تحب أن تأكل اليوم؟" subtitle="اختر من أفضل الأصناف">
        <div className="scrollbar-hide flex gap-4 overflow-x-auto px-4 pb-1">
          {CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setCategory(active ? "" : c.id)}
                className="group flex w-20 shrink-0 flex-col items-center gap-2"
              >
                <div
                  className={`flex h-16 w-16 items-center justify-center rounded-full border text-3xl transition-all group-hover:-translate-y-1 ${
                    active
                      ? "border-transparent bg-brand-gradient shadow-brand"
                      : "border-border bg-card shadow-sm group-hover:shadow-brand"
                  }`}
                >
                  {c.emoji}
                </div>

                <span
                  className={`text-[11px] font-semibold ${
                    active ? "text-[var(--brand)]" : "text-foreground"
                  }`}
                >
                  {c.name}
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      {/* Featured horizontal */}
      {!activeFilter && (showSkeleton || featured.length > 0) && (
        <Section title="مطاعم مميزة" subtitle="اختيارات AHO لك">
          <div className="scrollbar-hide flex gap-3 overflow-x-auto px-4 pb-2">
            {showSkeleton
              ? [0, 1, 2].map((i) => <StoreCardCompactSkeleton key={i} />)
              : featured.map((s) => (
                  <StoreCardCompact key={s._id} s={s} onOpen={() => openStore(s)} />
                ))}
          </div>
        </Section>
      )}

      {/* All / Filtered */}
      <Section
        title={activeFilter ? `النتائج (${showSkeleton ? "..." : filtered.length})` : "القريب منك"}
        subtitle={activeFilter ? "متاجر مطابقة لبحثك" : "متاجر يمكن أن تصلك بسرعة"}
      >
        <div className="grid gap-4 px-4 sm:grid-cols-2 lg:grid-cols-3">
          {showSkeleton &&
            [0, 1, 2].map((i) => <StoreCardSkeleton key={i} />)}


          {stores.isError && !showSkeleton && (
            <div className="sm:col-span-2 lg:col-span-3">
              <ErrorState
                title="تعذر تحميل المتاجر"
                message={
                  stores.error instanceof ApiError
                    ? stores.error.message
                    : "تأكد من اتصالك بالإنترنت وحاول مرة أخرى."
                }
                retrying={stores.isFetching}
                onRetry={() => stores.refetch()}
              />
            </div>
          )}


          {!showSkeleton && !stores.isError && filtered.length === 0 && (
            <div className="sm:col-span-2 lg:col-span-3">
              <EmptyState
                icon={<StoreIcon className="h-8 w-8" />}
                title={activeFilter ? "لا توجد نتائج مطابقة" : "لا توجد متاجر متاحة"}
                message={
                  activeFilter
                    ? "جرّب كلمة بحث أخرى أو غيّر التصنيف."
                    : `لا توجد متاجر${zoneName ? ` في ${zoneName}` : ""} حالياً.`
                }
                action={
                  activeFilter ? (
                    <button
                      onClick={clearFilters}
                      className="rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand"
                    >
                      مسح الفلاتر
                    </button>
                  ) : undefined
                }
              />
            </div>
          )}


          {!showSkeleton &&
            !stores.isError &&
            filtered.map((s) => (
              <StoreCard key={s._id} s={s} onOpen={() => openStore(s)} />
            ))}
        </div>
      </Section>

      <StoreDetailsSheet store={selected} onClose={closeStore} />
    </div>

  );
}

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-[11px] font-bold text-foreground">
      {label}
      <button onClick={onRemove} aria-label={`إزالة ${label}`}>
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: ReactNode;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-6">
      <header className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 px-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-foreground">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <span className="flex shrink-0 items-center gap-0.5 text-xs font-bold text-[var(--brand)]">
          الكل <ChevronLeft className="h-4 w-4" />
        </span>
      </header>

      {children}
    </section>
  );
}

function StoreCover({ s }: { s: Store }) {
  return (
    <>
      <img
        src={storeCoverUrl(s)}
        alt={s.name}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
      />
      {/* readability scrim */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent" />
      {/* warm brand light on hover */}
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 bg-linear-to-tr from-[var(--brand)]/35 via-transparent to-[var(--brand-accent)]/30" />
      {/* glossy sheen sweep */}
      <div className="pointer-events-none absolute -inset-y-10 -start-1/2 w-1/2 rotate-12 bg-linear-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-700 group-hover:start-full group-hover:opacity-100" />
      {/* soft top light */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-white/15 to-transparent" />
    </>
  );
}

function StoreCard({ s, onOpen }: { s: Store; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="group relative block w-full overflow-hidden rounded-3xl bg-card border border-border text-start shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-[var(--brand)]/40 hover:shadow-[0_18px_40px_-18px_color-mix(in_oklab,var(--brand)_60%,transparent)]"
    >
      <div className="relative h-44 overflow-hidden sm:h-52">
        <StoreCover s={s} />
        <span className="absolute top-3 start-3 flex h-9 w-9 items-center justify-center rounded-full bg-card/85 backdrop-blur-md text-[var(--brand)] shadow-md ring-1 ring-white/40 transition-transform duration-300 group-hover:scale-110">
          <Heart className="h-4 w-4" />
        </span>
        <img
          src={storeLogoUrl(s)}
          alt=""
          loading="lazy"
          className="absolute -bottom-6 end-4 h-16 w-16 rounded-full border-4 border-card object-cover shadow-lg bg-card transition-transform duration-300 group-hover:scale-105"
        />

        {!s.isOpen && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
            <span className="rounded-full bg-destructive px-3 py-1 text-xs font-black text-destructive-foreground">
              مغلق الآن
            </span>
          </div>
        )}
        {s.isOpen && s.deliveryFee === 0 && (
          <span className="absolute bottom-3 start-3 flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg ring-1 ring-white/30 backdrop-blur-sm [text-shadow:0_1px_2px_rgba(0,0,0,.35)]">
            <Bike className="h-3 w-3" /> توصيل مجاني
          </span>
        )}
        <span className="absolute bottom-3 end-24 max-w-[55%] truncate text-sm font-black text-white opacity-0 transition-all duration-300 group-hover:opacity-100 [text-shadow:0_2px_6px_rgba(0,0,0,.6)]">
          {s.name}
        </span>
      </div>
      <div className="p-4 pt-7">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-foreground">{s.name}</h3>
            {s.description && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{s.description}</p>
            )}
          </div>
          {typeof s.rating === "number" && (
            <div className="flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-1">
              <Star className="h-3.5 w-3.5 fill-[var(--brand-accent)] text-[var(--brand-accent)]" />
              <span className="text-xs font-bold">{s.rating.toFixed(1)}</span>
            </div>
          )}
        </div>
        <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {s.etaMinutes || 30} د
          </span>
          <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
          <span>توصيل {formatEGP(s.deliveryFee)}</span>
          {typeof s.minOrder === "number" && s.minOrder > 0 && (
            <>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>حد أدنى {formatEGP(s.minOrder)}</span>
            </>
          )}
          <ChevronLeft className="ms-auto h-4 w-4 text-[var(--brand)]" />
        </div>
      </div>
    </button>
  );
}

function StoreCardCompact({ s, onOpen }: { s: Store; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="group block w-56 shrink-0 overflow-hidden rounded-2xl bg-card border border-border text-start shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-[var(--brand)]/40 hover:shadow-[0_16px_32px_-16px_color-mix(in_oklab,var(--brand)_55%,transparent)]"
    >
      <div className="relative h-28 overflow-hidden">
        <StoreCover s={s} />
        <img
          src={storeLogoUrl(s, 96)}
          alt=""
          loading="lazy"
          className="absolute bottom-2 end-2 h-10 w-10 rounded-full border-2 border-card object-cover shadow-lg bg-card transition-transform duration-300 group-hover:scale-110"
        />
      </div>
      <div className="p-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="truncate text-sm font-bold">{s.name}</h4>
          {typeof s.rating === "number" && (
            <div className="flex items-center gap-0.5">
              <Star className="h-3 w-3 fill-[var(--brand-accent)] text-[var(--brand-accent)]" />
              <span className="text-xs font-semibold">{s.rating.toFixed(1)}</span>
            </div>
          )}
        </div>
        <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
          <Clock className="h-3 w-3" /> {s.etaMinutes || 30} د · {formatEGP(s.deliveryFee)}
        </p>
      </div>
    </button>
  );
}

/* ---------------- Hero carousel (عروض + متاجر) ---------------- */

type HeroSlide =
  | { kind: "promo"; id: string; title: string; subtitle: string; cta: string; gradient: string; emoji: string }
  | { kind: "store"; id: string; store: Store };

function HeroCarousel({ stores, onOpenStore }: { stores: Store[]; onOpenStore: (s: Store) => void }) {
  const slides: HeroSlide[] = useMemo(() => {
    const promos: HeroSlide[] = BANNERS.map((b) => ({ kind: "promo" as const, ...b }));
    const storeSlides: HeroSlide[] = stores.slice(0, 5).map((s) => ({
      kind: "store" as const,
      id: `s-${s._id}`,
      store: s,
    }));
    // تبديل: عرض ثم متجر ثم عرض...
    const out: HeroSlide[] = [];
    const max = Math.max(promos.length, storeSlides.length);
    for (let i = 0; i < max; i++) {
      if (promos[i]) out.push(promos[i]);
      if (storeSlides[i]) out.push(storeSlides[i]);
    }
    return out;
  }, [stores]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  useEffect(() => {
    if (paused || count < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 4000);
    return () => clearInterval(t);
  }, [paused, count]);

  const touch = useState<{ x: number } | null>(null);
  const [start, setStart] = touch;

  if (!count) return null;

  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + count) % count);

  return (
    <div
      className="mt-4 px-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="relative h-44 overflow-hidden rounded-3xl shadow-brand sm:h-56"
        onTouchStart={(e) => setStart({ x: e.touches[0].clientX })}
        onTouchEnd={(e) => {
          if (!start) return;
          const dx = e.changedTouches[0].clientX - start.x;
          if (Math.abs(dx) > 40) go(dx > 0 ? -1 : 1);
          setStart(null);
        }}
      >
        {slides.map((s, i) => (
          <div
            key={s.id}
            className={`absolute inset-0 transition-all duration-700 ease-out ${
              i === index
                ? "opacity-100 scale-100 pointer-events-auto"
                : "opacity-0 scale-105 pointer-events-none"
            }`}
            aria-hidden={i !== index}
          >
            {s.kind === "promo" ? (
              <div
                className={`relative h-full w-full bg-linear-to-tr ${s.gradient} p-5 text-white`}
              >
                <div className="relative z-10 max-w-[70%]">
                  <p className="text-xs font-bold opacity-90">{s.subtitle}</p>
                  <h3 className="mt-1 text-xl font-black leading-tight">{s.title}</h3>
                  <span className="mt-3 inline-block rounded-full bg-white/95 px-4 py-1.5 text-xs font-black text-[var(--brand)] shadow">
                    {s.cta}
                  </span>
                </div>
                <div className="absolute -bottom-3 -end-3 text-8xl opacity-90">{s.emoji}</div>
              </div>
            ) : (
              <button
                onClick={() => onOpenStore(s.store)}
                className="group relative block h-full w-full text-start"
              >
                <img
                  src={storeCoverUrl(s.store, 1200, 600)}
                  alt={s.store.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-4 start-4 end-4 flex items-center gap-3 text-white">
                  <img
                    src={storeLogoUrl(s.store, 96)}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-2xl border-2 border-white/80 object-cover shadow-lg"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white/85">متجر مميز</p>
                    <h3 className="truncate text-lg font-black">{s.store.name}</h3>
                    <p className="flex items-center gap-2 text-[11px] font-semibold text-white/85">
                      <Star className="h-3 w-3 fill-current text-[var(--brand-accent)]" />
                      {s.store.rating?.toFixed(1) || "4.7"}
                      <span className="opacity-70">•</span>
                      <Bike className="h-3 w-3" /> توصيل سريع
                    </p>
                  </div>
                </div>
              </button>
            )}
          </div>
        ))}

        {count > 1 && (
          <>
            <button
              onClick={() => go(-1)}
              aria-label="السابق"
              className="absolute top-1/2 start-2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/55 sm:flex"
            >
              <ChevronLeft className="h-5 w-5 rotate-180" />
            </button>
            <button
              onClick={() => go(1)}
              aria-label="التالي"
              className="absolute top-1/2 end-2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/55 sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="absolute bottom-2 start-0 end-0 z-20 flex justify-center gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => setIndex(i)}
                  aria-label={`شريحة ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === index ? "w-6 bg-white" : "w-1.5 bg-white/55"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
