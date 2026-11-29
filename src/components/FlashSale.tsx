import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Zap, Timer, ChevronLeft } from "lucide-react";
import type { Store } from "@/lib/types";
import { smartProductImage } from "@/lib/images";
import { formatEGP } from "@/lib/format";
import { flashDealsQueryOptions, type FlashDeal } from "@/lib/offers";

/** لا يوجد عدّاد إلا بتاريخ انتهاء حقيقي ومستقبلي من الخادم. */
function nextDeadline(fromApi?: string): number | null {
  if (!fromApi) return null;
  const time = new Date(fromApi).getTime();
  return !Number.isNaN(time) && time > Date.now() ? time : null;
}

function useCountdown(endsAt?: string) {
  const [deadline, setDeadline] = useState<number | null>(() => nextDeadline(endsAt));
  const [left, setLeft] = useState(() => deadline === null ? 0 : deadline - Date.now());

  useEffect(() => {
    setDeadline(nextDeadline(endsAt));
  }, [endsAt]);

  useEffect(() => {
    if (deadline === null) return;
    const t = setInterval(() => {
      const diff = deadline - Date.now();
      if (diff <= 0) {
        setDeadline(null);
        setLeft(0);
      } else {
        setLeft(diff);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline]);

  if (deadline === null) return null;
  const total = Math.max(0, Math.floor(left / 1000));
  return {
    h: String(Math.floor(total / 3600)).padStart(2, "0"),
    m: String(Math.floor((total % 3600) / 60)).padStart(2, "0"),
    s: String(total % 60).padStart(2, "0"),
  };
}

function TimeBox({ value }: { value: string }) {
  return (
    <span className="min-w-8 rounded-lg bg-background/25 px-2 py-1 text-center text-sm font-extrabold tabular-nums text-primary-foreground backdrop-blur-sm">
      {value}
    </span>
  );
}

function DealSkeleton() {
  return (
    <div className="w-40 shrink-0 overflow-hidden rounded-2xl bg-card">
      <div className="h-24 w-full animate-pulse bg-muted" />
      <div className="space-y-2 p-2.5">
        <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-2.5 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

function DealCard({ deal }: { deal: FlashDeal }) {
  const pct = Math.round((deal.sold / Math.max(1, deal.total)) * 100);
  const img = smartProductImage(
    { _id: deal.id, image: deal.image, name: deal.title },
    { name: deal.storeName },
  );

  return (
    <Link
      to="/store/$id"
      params={{ id: deal.storeId }}
      search={{ q: "", cat: "", sort: "default", available: false }}
      className="group w-40 shrink-0 overflow-hidden rounded-2xl bg-card text-right shadow-sm transition-transform active:scale-[0.98]"
    >
      <div className="relative h-24 w-full overflow-hidden">
        <img
          src={img}
          alt={deal.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {deal.discount > 0 && (
          <span className="absolute right-2 top-2 rounded-full bg-[var(--brand-accent)] px-2 py-0.5 text-[11px] font-extrabold text-primary-foreground shadow">
            -{deal.discount}%
          </span>
        )}
      </div>

      <div className="space-y-1.5 p-2.5">
        <p className="truncate text-[13px] font-bold text-foreground">{deal.title}</p>
        {deal.storeName && (
          <p className="truncate text-[11px] text-muted-foreground">{deal.storeName}</p>
        )}

        <div className="flex items-baseline gap-1.5">
          <span className="text-sm font-extrabold text-[var(--brand)]">
            {formatEGP(deal.price)}
          </span>
          {deal.oldPrice > deal.price && (
            <span className="text-[11px] text-muted-foreground line-through">
              {formatEGP(deal.oldPrice)}
            </span>
          )}
        </div>

        {deal.total > 0 && <>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-[var(--brand-accent)]"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-[10px] font-semibold text-muted-foreground">
            اتباع {deal.sold} من {deal.total}
          </p>
        </>}
      </div>
    </Link>
  );
}

export function FlashSale({ stores }: { stores: Store[] }) {
  const qc = useQueryClient();
  const storeIds = stores.map((s) => s._id).filter(Boolean);
  const { data, isLoading, isError } = useQuery(flashDealsQueryOptions(storeIds, qc));
  const deals = data ?? [];
  const countdown = useCountdown(deals[0]?.endsAt);

  if (storeIds.length === 0) return null;
  if (isError || (!isLoading && deals.length === 0)) return null;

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
              <h2 className="text-base font-extrabold text-primary-foreground">فلاش سيل ⚡</h2>
              <p className="text-[11px] font-medium text-primary-foreground/80">
                عروض محدودة تنتهي قريب
              </p>
            </div>
          </div>

          {countdown && <div className="flex items-center gap-1.5" dir="ltr">
            <Timer className="h-4 w-4 text-primary-foreground/90" />
            <TimeBox value={countdown.h} />
            <span className="text-primary-foreground/70">:</span>
            <TimeBox value={countdown.m} />
            <span className="text-primary-foreground/70">:</span>
            <TimeBox value={countdown.s} />
          </div>}
        </div>

        {/* Deals */}
        <div className="scrollbar-hide mt-4 flex gap-3 overflow-x-auto px-4 pb-4">
          {isLoading
            ? [0, 1, 2].map((i) => <DealSkeleton key={i} />)
            : deals.map((d) => <DealCard key={`${d.storeId}-${d.id}`} deal={d} />)}

          {!isLoading && deals.length > 2 && (
            <div className="flex w-24 shrink-0 items-center justify-center">
              <span className="flex flex-col items-center gap-1 text-[11px] font-bold text-primary-foreground/90">
                <ChevronLeft className="h-6 w-6" />
                مرّر للمزيد
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
