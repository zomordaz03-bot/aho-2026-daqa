import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMe } from "@/lib/auth";
import type { Store, Zone, Address } from "@/lib/types";
import { AhoLogo } from "@/components/AhoLogo";
import { MapPin, Search, Utensils, ShoppingBasket, Pill, Coffee, Cookie, Store as StoreIcon, Star, Clock } from "lucide-react";
import { useMemo, useState } from "react";
import { formatEGP } from "@/lib/format";

export const Route = createFileRoute("/_app/home")({
  component: HomePage,
});

const CATEGORIES: Array<{ key: Store["type"]; label: string; Icon: typeof Utensils; color: string }> = [
  { key: "restaurant", label: "مطاعم", Icon: Utensils, color: "var(--brand)" },
  { key: "grocery", label: "بقالة", Icon: ShoppingBasket, color: "var(--brand-accent)" },
  { key: "pharmacy", label: "صيدلية", Icon: Pill, color: "var(--brand)" },
  { key: "bakery", label: "مخبوزات", Icon: Cookie, color: "var(--brand-accent)" },
  { key: "coffee", label: "قهوة", Icon: Coffee, color: "var(--brand)" },
  { key: "other", label: "أخرى", Icon: StoreIcon, color: "var(--brand-accent)" },
];

function HomePage() {
  const { data: me } = useMe();
  const [type, setType] = useState<Store["type"] | null>(null);
  const [q, setQ] = useState("");

  const defaultAddr: Address | undefined = me?.addresses?.find((a) => a.isDefault) || me?.addresses?.[0];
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
      if (type) params.set("type", type);
      return api<Store[]>(`/customer/stores${params.toString() ? `?${params}` : ""}`);
    },
  });

  const filtered = useMemo(() => {
    const list = stores.data || [];
    if (!q.trim()) return list;
    const s = q.trim();
    return list.filter((st) => st.name.includes(s) || st.description?.includes(s));
  }, [stores.data, q]);

  return (
    <div>
      {/* Header */}
      <header className="bg-brand-gradient text-white pt-6 pb-8 px-5 rounded-b-3xl shadow-brand">
        <div className="flex items-center justify-between">
          <div className="bg-white rounded-2xl p-1.5 shadow-brand">
            <AhoLogo size={40} showText={false} />
          </div>
          <Link
            to="/profile"
            className="flex items-center gap-1.5 text-xs bg-white/15 backdrop-blur px-3 py-1.5 rounded-full"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span className="font-semibold">
              {zoneName || (defaultAddr ? "عنوان محفوظ" : "أضف عنوان")}
            </span>
          </Link>
        </div>

        <div className="mt-5">
          <h1 className="text-xl font-bold">أهلاً {me?.name || "بيك"} 👋</h1>
          <p className="text-white/85 text-sm mt-0.5">إيه اللي تحب تطلبه دلوقتي؟</p>
        </div>

        <div className="mt-5 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن مطعم أو متجر..."
            className="w-full h-12 rounded-2xl bg-white text-foreground pr-10 pl-4 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]"
          />
        </div>
      </header>

      {/* Categories */}
      <section className="px-5 mt-6">
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
          <button
            onClick={() => setType(null)}
            className={`shrink-0 px-4 h-10 rounded-full text-sm font-semibold border transition ${
              type === null
                ? "bg-[var(--brand)] text-white border-[var(--brand)]"
                : "bg-card border-border text-foreground"
            }`}
          >
            الكل
          </button>
          {CATEGORIES.map((c) => {
            const active = type === c.key;
            return (
              <button
                key={c.key}
                onClick={() => setType(active ? null : c.key)}
                className={`shrink-0 flex items-center gap-2 px-4 h-10 rounded-full text-sm font-semibold border transition ${
                  active
                    ? "bg-[var(--brand)] text-white border-[var(--brand)]"
                    : "bg-card border-border text-foreground"
                }`}
              >
                <c.Icon className="h-4 w-4" style={{ color: active ? "white" : c.color }} />
                {c.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Stores list */}
      <section className="px-5 mt-4">
        <h2 className="text-base font-bold mb-3">المتاجر القريبة</h2>

        {stores.isLoading && (
          <div className="grid gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        )}

        {stores.isError && (
          <p className="text-sm text-destructive">تعذر تحميل المتاجر. حاول لاحقاً.</p>
        )}

        {!stores.isLoading && filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <StoreIcon className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">
              لا توجد متاجر متاحة{zoneName ? ` في ${zoneName}` : ""} حالياً.
            </p>
          </div>
        )}

        <div className="grid gap-3">
          {filtered.map((s) => (
            <Link
              key={s._id}
              to="/store/$id"
              params={{ id: s._id }}
              className="block rounded-2xl bg-card border border-border overflow-hidden active:scale-[0.99] transition"
            >
              <div className="flex gap-3 p-3">
                <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-muted shrink-0">
                  {s.logo ? (
                    <img src={s.logo} alt={s.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--brand)]">
                      <StoreIcon className="h-8 w-8" />
                    </div>
                  )}
                  {!s.isOpen && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">مغلق</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold truncate">{s.name}</h3>
                    {s.rating && (
                      <span className="flex items-center gap-0.5 text-xs font-semibold text-[var(--brand-accent)]">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {s.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  {s.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                      {s.description}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {s.etaMinutes || 30} د
                    </span>
                    <span>·</span>
                    <span>توصيل {formatEGP(s.deliveryFee)}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
