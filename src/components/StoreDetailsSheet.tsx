import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  Star,
  Clock,
  Bike,
  MapPin,
  Store as StoreIcon,
  X,
  ShoppingBag,
  Share2,

} from "lucide-react";
import type { Store, Zone } from "@/lib/types";
import { formatEGP } from "@/lib/format";

function zoneName(s: Store) {
  if (s.zoneId && typeof s.zoneId === "object") return (s.zoneId as Zone).nameAr;
  return undefined;
}

export function StoreDetailsSheet({
  store,
  onClose,
}: {
  store: Store | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!store) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [store, onClose]);

  if (!store) return null;

  const area = zoneName(store);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        aria-label="إغلاق"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md animate-in slide-in-from-bottom duration-200 overflow-hidden rounded-t-3xl bg-card shadow-brand"
      >
        <div className="relative h-40">
          {store.cover ? (
            <img src={store.cover} alt={store.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-brand-gradient text-white/90">
              <StoreIcon className="h-10 w-10" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute top-4 end-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow"
          >
            <X className="h-4 w-4 text-foreground" />
          </button>
          {store.logo && (
            <img
              src={store.logo}
              alt=""
              className="absolute -bottom-6 start-5 h-16 w-16 rounded-2xl border-4 border-card bg-white object-cover shadow"
            />
          )}
        </div>

        <div className="px-5 pb-6 pt-8">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-lg font-black text-foreground">{store.name}</h3>
              {store.description && (
                <p className="mt-1 text-xs text-muted-foreground">{store.description}</p>
              )}
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black ${
                store.isOpen
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-destructive text-destructive-foreground"
              }`}
            >
              {store.isOpen ? "مفتوح الآن" : "مغلق الآن"}
            </span>
          </div>

          {area && (
            <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 text-[var(--brand-accent)]" /> {area}
            </p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2">
            <Info
              icon={<Star className="h-4 w-4 fill-[var(--brand-accent)] text-[var(--brand-accent)]" />}
              label="التقييم"
              value={typeof store.rating === "number" ? store.rating.toFixed(1) : "جديد"}
            />
            <Info
              icon={<Clock className="h-4 w-4 text-[var(--brand)]" />}
              label="وقت التوصيل"
              value={`${store.etaMinutes || 30} د`}
            />
            <Info
              icon={<Bike className="h-4 w-4 text-[var(--brand)]" />}
              label="التوصيل"
              value={store.deliveryFee === 0 ? "مجاني" : formatEGP(store.deliveryFee)}
            />
          </div>

          {typeof store.minOrder === "number" && store.minOrder > 0 && (
            <p className="mt-3 rounded-2xl bg-secondary px-4 py-2.5 text-xs font-semibold text-foreground">
              الحد الأدنى للطلب: {formatEGP(store.minOrder)}
            </p>
          )}

          <div className="mt-5 flex gap-2">
            <Link
              to="/store/$id"
              params={{ id: store._id }}
              onClick={onClose}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-gradient py-3 text-sm font-black text-white shadow-brand"
            >
              <StoreIcon className="h-4 w-4" /> الدخول للمتجر
            </Link>
            <button
              onClick={async () => {
                const url = `${window.location.origin}/store/${store._id}`;
                try {
                  if (navigator.share) await navigator.share({ title: store.name, url });
                  else await navigator.clipboard.writeText(url);
                } catch {
                  /* المستخدم ألغى المشاركة */
                }
              }}
              aria-label="مشاركة المتجر"
              className="flex items-center justify-center rounded-2xl border border-border bg-card px-4 py-3 text-sm font-bold text-foreground"
            >
              <Share2 className="h-4 w-4" />
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-secondary/60 p-3 text-center">
      <div className="flex justify-center">{icon}</div>
      <p className="mt-1 text-[10px] font-semibold text-muted-foreground">{label}</p>
      <p className="text-xs font-black text-foreground">{value}</p>
    </div>
  );
}
