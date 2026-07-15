import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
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
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { formatEGP } from "@/lib/format";

export const Route = createFileRoute("/_app/home")({
  component: HomePage,
});

const TYPE_OPTIONS: { value: Store["type"] | "all"; label: string; emoji: string }[] = [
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
  {
    id: "b3",
    title: "عروض حصرية للأعضاء",
    subtitle: "انضم لعائلة AHO Plus",
    cta: "اشترك",
    gradient: "from-[var(--brand)] via-[oklch(0.6_0.2_290)] to-[var(--brand-accent)]",
    emoji: "👑",
  },
];

function HomePage() {
  const { data: me } = useMe();
  const [type, setType] = useState<Store["type"] | "all">("all");
  const [q, setQ] = useState("");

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

  const stores = useQuery({
    queryKey: ["stores", zoneId, type],
    queryFn: () => {
      const params = new URLSearchParams();
      if (zoneId) params.set("zoneId", zoneId);
      if (type !== "all") params.set("type", type);
      return api<Store[]>(`/customer/stores${params.toString() ? `?${params}` : ""}`);
    },
  });

  const filtered = useMemo(() => {
    const list = stores.data || [];
    if (!q.trim()) return list;
    const s = q.trim();
    return list.filter((st) => st.name.includes(s) || st.description?.includes(s));
  }, [stores.data, q]);

  const activeFilter = q.trim().length > 0 || type !== "all";
  const featured = filtered.slice(0, 5);

  return (
    <div className="pb-4">
      {/* App bar */}
      <header className="sticky top-0 z-30 bg-background/85 backdrop-blur-xl">
        <div className="flex items-center justify-between px-4 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white p-1.5 shadow-brand">
              <AhoLogo size={38} showText={false} />
            </div>
            <div>
              <p className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                <MapPin className="h-3 w-3 text-[var(--brand-accent)]" /> التوصيل إلى
              </p>
              <Link
                to="/profile"
                className="flex items-center gap-1 text-sm font-bold text-foreground"
              >
                {zoneName || (defaultAddr ? "عنوان محفوظ" : "أضف عنوان")}
                <ChevronDown className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-2">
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
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن متجر أو قسم..."
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {q && (
            <button onClick={() => setQ("")} aria-label="مسح" className="text-muted-foreground">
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
        </div>
      </header>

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

      {/* Banners */}
      {!activeFilter && (
        <div className="scrollbar-hide mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
          {BANNERS.map((b) => (
            <div
              key={b.id}
              className={`relative min-w-[85%] snap-center overflow-hidden rounded-3xl bg-gradient-to-tr ${b.gradient} p-5 text-white shadow-brand`}
            >
              <div className="relative z-10 max-w-[70%]">
                <p className="text-xs font-bold opacity-90">{b.subtitle}</p>
                <h3 className="mt-1 text-lg font-black leading-tight">{b.title}</h3>
                <button className="mt-3 rounded-full bg-white/95 px-4 py-1.5 text-xs font-black text-[var(--brand)] shadow">
                  {b.cta}
                </button>
              </div>
              <div className="absolute -bottom-2 -end-2 text-8xl opacity-90">{b.emoji}</div>
            </div>
          ))}
        </div>
      )}

      {/* Categories */}
      {!activeFilter && (
        <Section title="ماذا تحب أن تأكل اليوم؟" subtitle="اختر من أفضل الأصناف">
          <div className="scrollbar-hide flex gap-3 overflow-x-auto px-4 pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setQ(c.name)}
                className="group flex w-20 shrink-0 flex-col items-center gap-2"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-card border border-border text-3xl shadow-sm transition-all group-hover:-translate-y-1 group-hover:shadow-brand">
                  {c.emoji}
                </div>
                <span className="text-[11px] font-semibold text-foreground">{c.name}</span>
              </button>
            ))}
          </div>
        </Section>
      )}

      {/* Featured horizontal */}
      {!activeFilter && featured.length > 0 && (
        <Section title="مطاعم مميزة" subtitle="اختيارات AHO لك">
          <div className="scrollbar-hide flex gap-3 overflow-x-auto px-4 pb-2">
            {featured.map((s) => (
              <StoreCardCompact key={s._id} s={s} />
            ))}
          </div>
        </Section>
      )}

      {/* All / Filtered */}
      <Section
        title={activeFilter ? `النتائج (${filtered.length})` : "القريب منك"}
        subtitle={activeFilter ? "متاجر مطابقة لبحثك" : "متاجر يمكن أن تصلك بسرعة"}
      >
        <div className="space-y-4 px-4">
          {stores.isLoading && (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="animate-pulse overflow-hidden rounded-3xl bg-card border border-border"
                >
                  <div className="h-36 bg-muted" />
                  <div className="space-y-2 p-4">
                    <div className="h-4 w-1/2 rounded bg-muted" />
                    <div className="h-3 w-1/3 rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {stores.isError && !stores.isLoading && (
            <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-6 text-center">
              <p className="text-sm font-bold">تعذر تحميل المتاجر</p>
              <button
                onClick={() => stores.refetch()}
                className="mt-3 rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand"
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {!stores.isLoading && !stores.isError && filtered.length === 0 && (
            <div className="rounded-3xl border border-dashed border-border p-8 text-center">
              <StoreIcon className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">
                لا توجد متاجر متاحة{zoneName ? ` في ${zoneName}` : ""} حالياً.
              </p>
            </div>
          )}

          {!stores.isLoading &&
            !stores.isError &&
            filtered.map((s) => <StoreCard key={s._id} s={s} />)}
        </div>
      </Section>
    </div>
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
      <header className="mb-3 flex items-end justify-between gap-3 px-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <button className="flex items-center gap-0.5 text-xs font-semibold text-[var(--brand)]">
          الكل <ChevronLeft className="h-4 w-4" />
        </button>
      </header>
      {children}
    </section>
  );
}

function StoreCover({ s }: { s: Store }) {
  if (s.cover) {
    return (
      <img src={s.cover} alt={s.name} className="h-full w-full object-cover" />
    );
  }
  return (
    <div className="h-full w-full bg-brand-gradient flex items-center justify-center text-white/90">
      <StoreIcon className="h-10 w-10" />
    </div>
  );
}

function StoreCard({ s }: { s: Store }) {
  return (
    <Link
      to="/store/$id"
      params={{ id: s._id }}
      className="group block overflow-hidden rounded-3xl bg-card border border-border shadow-sm transition-all hover:-translate-y-1 hover:shadow-brand"
    >
      <div className="relative h-40 overflow-hidden">
        <StoreCover s={s} />
        {s.logo && (
          <img
            src={s.logo}
            alt=""
            className="absolute bottom-3 end-3 h-14 w-14 rounded-2xl border-2 border-white/90 object-cover shadow-md bg-white"
          />
        )}
        {!s.isOpen && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
            <span className="rounded-full bg-destructive px-3 py-1 text-xs font-black text-destructive-foreground">
              مغلق الآن
            </span>
          </div>
        )}
        {s.isOpen && s.deliveryFee === 0 && (
          <span className="absolute bottom-3 start-3 flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
            <Bike className="h-3 w-3" /> توصيل مجاني
          </span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-foreground">{s.name}</h3>
            {s.description && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {s.description}
              </p>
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
        </div>
      </div>
    </Link>
  );
}

function StoreCardCompact({ s }: { s: Store }) {
  return (
    <Link
      to="/store/$id"
      params={{ id: s._id }}
      className="group block w-56 shrink-0 overflow-hidden rounded-2xl bg-card border border-border shadow-sm transition-all hover:-translate-y-1 hover:shadow-brand"
    >
      <div className="relative h-28 overflow-hidden">
        <StoreCover s={s} />
        {s.logo && (
          <img
            src={s.logo}
            alt=""
            className="absolute bottom-2 end-2 h-10 w-10 rounded-xl border-2 border-white/90 object-cover shadow bg-white"
          />
        )}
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
    </Link>
  );
}
