import { useState } from "react";
import { X } from "lucide-react";
import p68 from "@/assets/promo/p68.json";
import p70 from "@/assets/promo/p70.json";
import p71 from "@/assets/promo/p71.json";
import p72 from "@/assets/promo/p72.json";
import p73 from "@/assets/promo/p73.json";
import p74 from "@/assets/promo/p74.json";
import p77 from "@/assets/promo/p77.json";
import p78 from "@/assets/promo/p78.json";
import p79 from "@/assets/promo/p79.json";

const POSTERS = [
  { id: "allinone", src: p78.url, label: "كل طلبات البيت" },
  { id: "food", src: p73.url, label: "جعان؟" },
  { id: "offers", src: p74.url, label: "عروض" },
  { id: "market", src: p72.url, label: "البقالة" },
  { id: "pharmacy", src: p71.url, label: "الصيدلية" },
  { id: "arrived", src: p68.url, label: "طلبك وصل" },
  { id: "oneclick", src: p70.url, label: "ضغطة واحدة" },
  { id: "fast-en", src: p77.url, label: "Fast Delivery" },
  { id: "home-en", src: p79.url, label: "All your home needs" },
];

/** Story-style portrait promo cards with a full-screen viewer. */
export function PromoPosters() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="mt-5" aria-label="عروض AHO">
      <h2 className="mb-3 px-4 text-base font-black text-foreground">اكتشف مع أهو</h2>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
        {POSTERS.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={p.label}
            className="relative aspect-[9/16] w-32 shrink-0 snap-start overflow-hidden rounded-2xl shadow-md ring-2 ring-primary/20 transition active:scale-95"
          >
            <img src={p.src} alt={p.label} loading="lazy" className="h-full w-full object-contain" />
          </button>
        ))}
      </div>
      {open !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/90 p-4"
          onClick={() => setOpen((open + 1) % POSTERS.length)}
        >
          <img
            src={POSTERS[open].src}
            alt={POSTERS[open].label}
            className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
          />
          <button
            type="button"
            aria-label="إغلاق"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(null);
            }}
            className="absolute top-6 end-6 rounded-full bg-background p-2 text-foreground shadow"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </section>
  );
}
