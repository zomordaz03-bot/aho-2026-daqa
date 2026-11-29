import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatEGP } from "@/lib/format";
import { flashDealsQueryOptions } from "@/lib/offers";
import type { Store } from "@/lib/types";
import burger from "@/assets/food/burger.jpg.asset.json";
import pizza from "@/assets/food/pizza.jpg.asset.json";
import chicken from "@/assets/food/chicken.jpg.asset.json";
import grill from "@/assets/food/grill.jpg.asset.json";
import seafood from "@/assets/food/seafood.jpg.asset.json";
import sweets from "@/assets/food/sweets.jpg.asset.json";
import juice from "@/assets/food/juice.jpg.asset.json";
import healthy from "@/assets/food/healthy.jpg.asset.json";

export const FOOD_CATEGORIES = [
  { id: "burger", name: "برجر", image: burger.url },
  { id: "pizza", name: "بيتزا", image: pizza.url },
  { id: "chicken", name: "دجاج", image: chicken.url },
  { id: "grill", name: "مشويات", image: grill.url },
  { id: "seafood", name: "أسماك", image: seafood.url },
  { id: "sweets", name: "حلويات", image: sweets.url },
  { id: "juice", name: "عصائر", image: juice.url },
  { id: "healthy", name: "صحي", image: healthy.url },
];

type Poster = { id: string; title: string; imageUrl: string; storeId: string; storeName?: string; pricePiasters?: number; oldPricePiasters?: number };

export function HomeDiscovery({ stores, category, onCategory }: { stores: Store[]; category: string; onCategory: (id: string) => void }) {
  const [all, setAll] = useState(false);
  const queryClient = useQueryClient();
  const content = useQuery({
    queryKey: ["home-discovery-content"],
    queryFn: () => api<{ items: Array<Poster & { section: string }> }>("/customer/app-content"),
    staleTime: 60_000,
    retry: 1,
  });
  const managed = (content.data?.items ?? [])
    .filter((p) => (p.section === "discover" || p.section === "flash_deal") && p.imageUrl && p.storeId)
    .map(({ id, title, imageUrl, storeId, storeName, pricePiasters, oldPricePiasters }) => ({ id, title, imageUrl, storeId, storeName, pricePiasters, oldPricePiasters }));
  const storeIds = stores.map((store) => store._id).filter(Boolean);
  const live = useQuery({
    ...flashDealsQueryOptions(storeIds, queryClient),
    enabled: !content.isPending && managed.length === 0 && storeIds.length > 0,
  });
  const liveOffers: Poster[] = (live.data ?? []).filter((deal) => deal.image).map((deal) => ({
    id: `live-${deal.id}`,
    title: deal.title,
    imageUrl: deal.image as string,
    storeId: deal.storeId,
    storeName: deal.storeName,
    pricePiasters: deal.price,
    oldPricePiasters: deal.oldPrice,
  }));
  const offers = managed.length ? managed : liveOffers;
  const offersPending = content.isPending || (managed.length === 0 && storeIds.length > 0 && live.isPending);
  const offersFailed = content.isError && (storeIds.length === 0 || live.isError);

  return <div className="mt-8 space-y-8 border-t border-border pt-7" data-home-discovery>
    <section aria-labelledby="food-discovery-title">
      <header className="mb-4 flex items-center justify-between gap-3 px-4">
        <h2 id="food-discovery-title" className="border-s-4 border-brand-accent ps-3 text-lg font-black text-foreground">نفسك في إيه النهارده؟</h2>
        <Button asChild variant="ghost" size="sm" className="shrink-0 gap-1 text-primary"><Link to="/categories">عرض الكل<ChevronLeft className="size-4" /></Link></Button>
      </header>
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2">
        {FOOD_CATEGORIES.map(cat => <Button key={cat.id} variant="ghost" onClick={() => onCategory(category === cat.id ? "" : cat.id)} aria-pressed={category === cat.id} className="group h-auto w-24 shrink-0 snap-start flex-col gap-2 whitespace-normal p-0 hover:bg-transparent">
          <img src={cat.image} alt="" loading="lazy" className={`aspect-square w-24 rounded-lg border-2 object-cover transition motion-safe:group-hover:-translate-y-1 ${category === cat.id ? "border-primary" : "border-border"}`} />
          <span className={`text-sm font-bold ${category === cat.id ? "text-primary" : "text-foreground"}`}>{cat.name}</span>
        </Button>)}
      </div>
    </section>
    <section aria-labelledby="today-offers-title">
      <header className="mb-4 flex items-center justify-between gap-3 px-4">
        <h2 id="today-offers-title" className="flex items-center gap-2 border-s-4 border-brand-accent ps-3 text-lg font-black text-foreground">عروض اليوم<Tag className="size-5 text-primary" /></h2>
        {offers.length > 6 && <Button variant="ghost" size="sm" className="text-primary" onClick={() => setAll(v => !v)}>{all ? "عرض أقل" : "عرض الكل"}<ChevronLeft className="size-4" /></Button>}
      </header>
      {offersPending ? <div className="flex gap-4 overflow-hidden px-4">{[0, 1].map(i => <div key={i} className="h-60 w-72 shrink-0 animate-pulse rounded-lg bg-muted" />)}</div>
        : offersFailed ? <div className="px-4 py-5 text-sm text-muted-foreground">تعذر تحميل العروض<Button variant="ghost" className="ms-2 text-primary" onClick={() => { void content.refetch(); void live.refetch(); }}>إعادة المحاولة</Button></div>
        : offers.length === 0 ? <p className="px-4 py-5 text-sm text-muted-foreground">مفيش عروض دلوقتي</p>
        : <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3">
          {(all ? offers : offers.slice(0, 6)).map(p => {
            const store = stores.find(s => s._id === p.storeId);
            return <Link key={p.id} to="/store/$id" params={{ id: p.storeId }} search={{ q: "", cat: "", sort: "default", available: false }} className="w-[min(288px,80vw)] shrink-0 snap-start overflow-hidden rounded-lg border border-border bg-card transition hover:border-primary">
              <div className="flex items-center justify-between bg-primary px-3 py-2 text-primary-foreground"><span className="text-xs font-black">AHO</span><Tag className="size-4 text-brand-accent" /></div>
              <img src={p.imageUrl} alt={p.title} loading="lazy" className="aspect-[8/5] w-full bg-card object-contain" />
              <div className="space-y-1 border-t border-border p-3">
                <h3 className="line-clamp-2 text-sm font-bold text-card-foreground">{p.title}</h3>
                {(store?.name || p.storeName) && <p className="truncate text-xs text-muted-foreground">{store?.name || p.storeName}</p>}
                {typeof p.pricePiasters === "number" && <p className="flex flex-wrap gap-2 text-sm font-black text-primary">{formatEGP(p.pricePiasters)}{typeof p.oldPricePiasters === "number" && p.oldPricePiasters > p.pricePiasters && <del className="text-xs font-normal text-muted-foreground">{formatEGP(p.oldPricePiasters)}</del>}</p>}
              </div>
            </Link>;
          })}
        </div>}
    </section>
  </div>;
}
