import { useEffect, useMemo, useRef, useState } from "react";
import { X, Star, Bike, Clock, ShoppingCart, MapPin } from "lucide-react";
import type { Store } from "@/lib/types";
import { storeCoverUrl, storeLogoUrl } from "@/lib/images";

const FIRST_DELAY = 12_000; // أول إعلان بعد 12 ثانية
const INTERVAL = 180_000; // إعلان جديد كل 3 دقايق
const LAST_KEY = "aho:ad:last";

/** إعلان متجر يظهر كل فترة مع زر تخطي */
export function StoreAdPopup({
  stores,
  onOpenStore,
}: {
  stores: Store[];
  onOpenStore: (s: Store) => void;
}) {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [closing, setClosing] = useState(false);
  const seen = useRef(0);

  const pool = useMemo(() => stores.slice(0, 12), [stores]);

  useEffect(() => {
    if (!pool.length) return;
    let timer: ReturnType<typeof setTimeout>;

    const show = () => {
      if (document.hidden) return schedule(30_000);
      setIdx(seen.current % pool.length);
      seen.current += 1;
      setOpen(true);
      try {
        localStorage.setItem(LAST_KEY, String(Date.now()));
      } catch {
        /* ignore */
      }
    };

    const schedule = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(show, ms);
    };

    let last = 0;
    try {
      last = Number(localStorage.getItem(LAST_KEY) || 0);
    } catch {
      /* ignore */
    }
    const since = Date.now() - last;
    schedule(last && since < INTERVAL ? Math.max(INTERVAL - since, FIRST_DELAY) : FIRST_DELAY);

    const loop = setInterval(() => {
      if (!document.hidden) show();
    }, INTERVAL);

    return () => {
      clearTimeout(timer);
      clearInterval(loop);
    };
  }, [pool]);

  const close = () => {
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 200);
  };

  if (!open || !pool.length) return null;
  const store = pool[idx];

  return (
    <div
      className={`fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm ${
        closing ? "animate-fade-out" : "animate-fade-in"
      }`}
      role="dialog"
      aria-modal="true"
      onClick={close}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-sm overflow-hidden rounded-[28px] bg-card shadow-2xl ${
          closing ? "animate-scale-out" : "animate-scale-in"
        }`}
      >
        {/* زر التخطي */}
        <button
          onClick={close}
          aria-label="تخطي الإعلان"
          className="absolute top-3 end-3 z-20 flex items-center gap-1 rounded-full bg-black/55 px-3 py-1.5 text-xs font-black text-white backdrop-blur-md transition hover:bg-black/75"
        >
          <X className="h-3.5 w-3.5" />
          تخطي
        </button>

        <div className="relative h-64">
          <img
            src={storeCoverUrl(store, 900, 900)}
            alt={store.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/25 to-black/20" />
          <span className="absolute top-3 start-3 rounded-full bg-[var(--brand-accent)] px-3 py-1 text-[10px] font-black text-white shadow">
            إعلان
          </span>

          <div className="absolute bottom-4 start-4 end-4 flex items-center gap-3 text-white">
            <img
              src={storeLogoUrl(store, 120)}
              alt=""
              className="h-14 w-14 shrink-0 rounded-2xl border-2 border-white/85 object-cover shadow-lg"
            />
            <div className="min-w-0">
              <h3 className="truncate text-xl font-black">{store.name}</h3>
              <p className="flex items-center gap-2 text-[11px] font-semibold text-white/85">
                <Star className="h-3 w-3 fill-current text-[var(--brand-accent)]" />
                {store.rating?.toFixed(1) || "4.7"}
                <span className="opacity-60">•</span>
                <Bike className="h-3 w-3" /> توصيل سريع
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 p-5 text-center">
          <p className="text-sm font-black text-foreground">
            أقوى العروض دلوقتي من {store.name}
          </p>
          <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            توصيل لكل مناطق الدقهلية
            <span className="opacity-60">•</span>
            <Clock className="h-3.5 w-3.5" /> خلال 30-45 دقيقة
          </p>

          <button
            onClick={() => {
              close();
              onOpenStore(store);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--brand)] py-3.5 text-sm font-black text-white shadow-brand transition hover:brightness-110 active:scale-[0.98]"
          >
            <ShoppingCart className="h-4 w-4" />
            اطلب الآن
          </button>
          <button
            onClick={close}
            className="w-full text-xs font-bold text-muted-foreground underline-offset-4 hover:underline"
          >
            تخطي الإعلان
          </button>
        </div>
      </div>
    </div>
  );
}
