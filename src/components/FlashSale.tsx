import { useEffect, useMemo, useState } from "react";
import { Zap, Timer, ChevronLeft } from "lucide-react";
import type { Store } from "@/lib/types";
import { storeCoverUrl } from "@/lib/images";
import { formatEGP } from "@/lib/format";

function hash(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/** نهاية العرض: أقرب حد زمني كل 3 ساعات */
function nextDeadline() {
  const now = new Date();
  const end = new Date(now);
  const block = Math.floor(now.getHours() / 3) * 3 + 3;
  end.setHours(block, 0, 0, 0);
  return end.getTime();
}

function useCountdown() {
  const [deadline, setDeadline] = useState(() => nextDeadline());
  const [left, setLeft] = useState(() => deadline - Date.now());

  useEffect(() => {
    const t = setInterval(() => {
      const diff = deadline - Date.now();
      if (diff <= 0) {
        const d = nextDeadline();
        setDeadline(d);
        setLeft(d - Date.now());
      } else {
        setLeft(diff);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline]);

  const total = Math.max(0, Math.floor(left / 1000));
  return {
    h: String(Math.floor(total / 3600)).padStart(2, "0"),
    m: String(Math.floor((total % 3600) / 60)).padStart(2, "0"),
    s: String(total % 60).padStart(2, "0"),
  };
}

type Deal = {
  store: Store;
  discount: number;
  price: number;
  oldPrice: number;
  sold: number;
  total: number;
  title: string;
};

const DEAL_TITLES = [
  "وجبة اليوم",
  "كومبو التوفير",
  "عرض الساعة",
  "أوردر العيلة",
  "الأكثر طلبًا",
  "خصم الافتتاح",
];

function TimeBox({ value }: { value: string }) {
  return (
    <span className="min-w-8 rounded-lg bg-background/25 px-2 py-1 text-center text-sm font-extrabold tabular-nums text-primary-foreground backdrop-blur-sm">
      {value}
    </span>
  );
}

export function FlashSale({
  stores,
  onOpenStore,
}: {
  stores: Store[];
  onOpenStore: (s: Store) => void;
}) {
  const { h, m, s } = useCountdown();

  const deals = useMemo<Deal[]>(() => {
    return stores.slice(0, 8).map((store, i) => {
      const seed = hash(store._id || String(i));
      const discount = 20 + (seed % 5) * 10; // 20..60
      const oldPrice = 6500 + (seed % 18) * 1500; // قروش
      const price = Math.round((oldPrice * (100 - discount)) / 100 / 50) * 50;
      const total = 20 + (seed % 40);
      const sold = Math.max(3, Math.round(total * (0.35 + ((seed >> 3) % 50) / 100)));
      return {
        store,
        discount,
        price,
        oldPrice,
        sold: Math.min(sold, total - 1),
        total,
        title: DEAL_TITLES[seed % DEAL_TITLES.length],
      };
    });
  }, [stores]);

  if (deals.length === 0) return null;

  return (
    <section className="mt-6">
      <div className="mx-4 overflow-hidden rounded-3xl bg-brand-gradient shadow-brand">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-background/25 backdrop-blur-sm">
              <Zap className="h-5 w-5 fill-current text-primary-foreground" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-primary-foreground">
                فلاش سيل ⚡
              </h2>
              <p className="text-[11px] font-medium text-primary-foreground/80">
                عروض محدودة تنتهي قريب
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Timer className="h-4 w-4 text-primary-foreground/90" />
            <TimeBox value={h} />
            <span className="text-primary-foreground/70">:</span>
            <TimeBox value={m} />
            <span className="text-primary-foreground/70">:</span>
            <TimeBox value={s} />
          </div>
        </div>

        {/* Deals */}
        <div className="scrollbar-hide mt-4 flex gap-3 overflow-x-auto px-4 pb-4">
          {deals.map((d) => {
            const pct = Math.round((d.sold / d.total) * 100);
            return (
              <button
                key={d.store._id}
                onClick={() => onOpenStore(d.store)}
                className="group w-40 shrink-0 overflow-hidden rounded-2xl bg-card text-right shadow-sm transition-transform active:scale-[0.98]"
              >
                <div className="relative h-24 w-full overflow-hidden">
                  <img
                    src={storeCoverUrl(d.store, 400, 300)}
                    alt={d.store.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute right-2 top-2 rounded-full bg-[var(--brand-accent)] px-2 py-0.5 text-[11px] font-extrabold text-primary-foreground shadow">
                    -{d.discount}%
                  </span>
                </div>

                <div className="space-y-1.5 p-2.5">
                  <p className="truncate text-[13px] font-bold text-foreground">
                    {d.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {d.store.name}
                  </p>

                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-extrabold text-[var(--brand)]">
                      {formatEGP(d.price)}
                    </span>
                    <span className="text-[11px] text-muted-foreground line-through">
                      {formatEGP(d.oldPrice)}
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-[var(--brand-accent)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-semibold text-muted-foreground">
                    اتباع {d.sold} من {d.total}
                  </p>
                </div>
              </button>
            );
          })}

          <div className="flex w-24 shrink-0 items-center justify-center">
            <span className="flex flex-col items-center gap-1 text-[11px] font-bold text-primary-foreground/90">
              <ChevronLeft className="h-6 w-6" />
              مرّر للمزيد
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
