import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatedPromoDialog } from "./AnimatedPromoDialog";
import { Button } from "@/components/ui/button";
import p68 from "@/assets/promo/p68.json";
import p70 from "@/assets/promo/p70.json";
import p71 from "@/assets/promo/p71.json";
import p72 from "@/assets/promo/p72.json";
import p73 from "@/assets/promo/p73.json";
import p77 from "@/assets/promo/p77.json";
import p78 from "@/assets/promo/p78.json";
import p79 from "@/assets/promo/p79.json";

const POSTERS = [
  { id: "allinone", src: p78.url, label: "كل طلبات البيت" },
  { id: "food", src: p73.url, label: "جعان؟" },
  { id: "market", src: p72.url, label: "البقالة" },
  { id: "pharmacy", src: p71.url, label: "الصيدلية" },
  { id: "arrived", src: p68.url, label: "طلبك وصل" },
  { id: "oneclick", src: p70.url, label: "ضغطة واحدة" },
  { id: "fast-en", src: p77.url, label: "Fast Delivery" },
  { id: "home-en", src: p79.url, label: "All your home needs" },
];

/** Portrait promo cards with a full-screen viewer and large-screen previous/next controls. */
export function PromoPosters() {
  const [open, setOpen] = useState<number | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const selected = open === null ? undefined : POSTERS[open];

  const scroll = (direction: "next" | "previous") => {
    const element = row.current;
    if (!element) return;
    const rtl = getComputedStyle(element).direction === "rtl";
    const sign = rtl ? -1 : 1;
    const amount = Math.max(240, element.clientWidth * 0.75);
    element.scrollBy({ left: (direction === "next" ? 1 : -1) * sign * amount, behavior: "smooth" });
  };

  return (
    <section className="mt-5" aria-label="عروض AHO">
      <h2 className="mb-3 px-4 text-base font-black text-foreground">اكتشف مع أهو</h2>
      <div className="relative">
        <Button
          variant="outline"
          size="icon"
          type="button"
          aria-label="البُوستر السابق"
          onClick={() => scroll("previous")}
          className="absolute end-1 top-[42%] z-10 hidden rounded-full bg-background/90 shadow-md lg:inline-flex"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          type="button"
          aria-label="البُوستر التالي"
          onClick={() => scroll("next")}
          className="absolute start-1 top-[42%] z-10 hidden rounded-full bg-background/90 shadow-md lg:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div
          ref={row}
          dir="rtl"
          className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {POSTERS.map((p, i) => (
            <Button
              variant="ghost"
              key={p.id}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={p.label}
              className="relative aspect-[4/5] h-auto w-[70vw] max-w-[320px] shrink-0 snap-start overflow-hidden rounded-2xl bg-primary/5 p-0 transition active:scale-[0.98] sm:w-[38vw] lg:w-[280px]"
            >
              <img
                src={p.src}
                alt={p.label}
                loading="lazy"
                className="pointer-events-none h-full w-full scale-[1.04] select-none object-contain"
              />
            </Button>
          ))}
        </div>
      </div>
      {selected && <AnimatedPromoDialog image={selected.src} title={selected.label} onClose={() => setOpen(null)} onNext={() => setOpen(v => v === null ? null : (v + 1) % POSTERS.length)} />}
    </section>
  );
}
