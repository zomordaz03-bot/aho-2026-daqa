import { Link } from "@tanstack/react-router";
import { Star, Clock, Bike, Heart } from "lucide-react";
import type { Store } from "@/lib/types";
import { storeCoverUrl, storeLogoUrl } from "@/lib/images";
import { formatEGP } from "@/lib/format";
import { favorites, useFavorites } from "@/lib/favorites";
import { useQueryClient } from "@tanstack/react-query";
import { storeQueryOptions } from "@/lib/stores";

export function StoreCard({ store }: { store: Store }) {
  const qc = useQueryClient();
  const prepare = () => { void qc.prefetchQuery(storeQueryOptions(store._id)); };
  const favs = useFavorites();
  const isFav = favs.stores.some((s) => s.id === store._id);

  return (
    <div className="group relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:shadow-lg">
      <Link
        to="/store/$id"
        params={{ id: store._id }}
        search={{ q: "", cat: "", sort: "default", available: false }}
        className="block"
        preload="intent"
        onPointerDown={prepare}
        onMouseEnter={prepare}
        onFocus={prepare}
      >
        <div className="relative h-36 w-full overflow-hidden">
          <img
            src={storeCoverUrl(store)}
            alt={store.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
          {!store.isOpen && (
            <span className="absolute inset-x-0 bottom-0 bg-black/65 py-1.5 text-center text-xs font-bold text-white">
              مغلق حالياً
            </span>
          )}
        </div>
        <div className="flex items-start gap-3 p-3.5">
          <img
            src={storeLogoUrl(store)}
            alt=""
            loading="lazy"
            className="h-12 w-12 shrink-0 rounded-2xl border border-border object-cover"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-black text-foreground">{store.name}</h3>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
              {store.description || "متجر شريك في AHO"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-muted-foreground">
              <span className="flex items-center gap-1 text-[var(--brand-accent)]">
                <Star className="h-3.5 w-3.5 fill-current" />
                {(store.rating ?? 4.5).toFixed(1)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {store.etaMinutes ?? 30} د
              </span>
              <span className="flex items-center gap-1">
                <Bike className="h-3.5 w-3.5" />
                {store.deliveryFee ? formatEGP(store.deliveryFee) : "مجاني"}
              </span>
            </div>
          </div>
        </div>
      </Link>

      <button
        type="button"
        aria-label={isFav ? "إزالة من المفضلة" : "إضافة للمفضلة"}
        aria-pressed={isFav}
        onClick={() =>
          favorites.toggleStore({
            id: store._id,
            name: store.name,
            type: store.type,
            logo: store.logo,
            cover: store.cover,
          })
        }
        className="absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-background/85 shadow backdrop-blur"
      >
        <Heart
          className={`h-4 w-4 ${isFav ? "fill-[var(--brand-accent)] text-[var(--brand-accent)]" : "text-foreground"}`}
        />
      </button>
    </div>
  );
}

export function StoreGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-3xl border border-border bg-card">
          <div className="h-36 w-full animate-pulse bg-muted" />
          <div className="space-y-2 p-3.5">
            <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
