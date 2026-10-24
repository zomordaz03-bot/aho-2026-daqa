import { useState } from "react";
import { ArrowRight, Bell, Heart, Package, Plus, Search, SlidersHorizontal, ArrowDownUp, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { favorites, useFavorites } from "@/lib/favorites";
import { formatEGP } from "@/lib/format";
import type { Product, Store } from "@/lib/types";

type Sort = "default" | "price-asc" | "price-desc" | "name";
type Props = {
  store: Store; menu: Record<string, Product[]>; products: Product[];
  query: string; category: string; sort: string; available: boolean;
  onSearch: (patch: { q?: string; cat?: string; sort?: Sort; available?: boolean }) => void;
  onOpen: (p: Product) => void; onAdd: (p: Product) => void;
};

export function MarketCatalogue({ store, menu, products, query, category, sort, available, onSearch, onOpen, onAdd }: Props) {
  const [panel, setPanel] = useState<"sort" | "filter" | null>(null);
  const favs = useFavorites();
  const sorts: { key: Sort; label: string }[] = [{ key: "default", label: "الافتراضي" }, { key: "price-asc", label: "الأقل سعراً" }, { key: "price-desc", label: "الأعلى سعراً" }, { key: "name", label: "الاسم (أ-ي)" }];
  const ordered = [...products];
  if (sort === "price-asc") ordered.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") ordered.sort((a, b) => b.price - a.price);
  if (sort === "name") ordered.sort((a, b) => a.name.localeCompare(b.name, "ar"));
  return <div className="bg-card pb-32">
    <div className="sticky top-0 z-20 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b border-border bg-card p-4">
      <Button asChild variant="outline" size="icon" className="size-11 rounded-full"><Link to="/restaurants" search={{ q: "", type: "grocery", category: "", open: false }} aria-label="رجوع"><ArrowRight /></Link></Button>
      <div className="relative min-w-0"><Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" /><input aria-label="ابحث داخل الماركت" value={query} onChange={(e) => onSearch({ q: e.target.value })} placeholder="نفسك في إيه؟" className="h-12 w-full rounded-lg border border-input bg-card ps-11 pe-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></div>
    </div>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-5">
      <div className="flex min-w-0 items-center gap-3">{store.logo && <img src={store.logo} alt="" className="size-11 shrink-0 rounded-lg object-contain" />}<div className="min-w-0"><h1 className="text-lg font-bold break-words">{store.name}</h1><p className="mt-1 text-xs text-muted-foreground">{store.isOpen ? "مفتوح الآن" : "مغلق"} · التوصيل {formatEGP(store.deliveryFee)}</p></div></div>
      <Button asChild variant="ghost" size="icon"><Link to="/notifications" aria-label="الإشعارات"><Bell /></Link></Button>
    </div>
    <div className="flex gap-2 overflow-x-auto px-3 pb-5 pt-2">
      {["", ...Object.keys(menu)].map((cat) => {
        const image = (cat ? menu[cat] : Object.values(menu).flat())?.find((p) => p.image)?.image;
        return <Button key={cat || "all"} variant="ghost" onClick={() => onSearch({ cat })} aria-pressed={category === cat} className="h-auto w-24 shrink-0 flex-col gap-2 whitespace-normal px-1 py-2">
          <span className="relative grid size-20 shrink-0 place-items-center"><span className={`absolute size-14 rotate-45 rounded-sm ${category === cat ? "bg-primary/15" : "bg-secondary"}`} />{image ? <img src={image} alt="" loading="lazy" className="relative size-20 object-contain" /> : <Package className="relative text-primary" />}</span>
          <span className={`min-h-10 text-center text-xs leading-5 ${category === cat ? "font-bold text-primary" : "text-foreground"}`}>{cat || "الكل"}</span>
        </Button>;
      })}
    </div>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 pb-5">
      <div className="flex min-w-0 flex-wrap gap-2"><Button variant="outline" onClick={() => setPanel("filter")} aria-pressed={available}><SlidersHorizontal />تصفية{available ? " •" : ""}</Button><Button variant="outline" onClick={() => setPanel("sort")} aria-label="ترتيب المنتجات"><ArrowDownUp />ترتيب{sort !== "default" ? " •" : ""}</Button></div><span className="shrink-0 text-xs text-muted-foreground">{products.length} منتج</span>
    </div>
    {(query || category || available || sort !== "default") && <Button variant="ghost" className="mb-3 ms-4" onClick={() => onSearch({ q: "", cat: "", sort: "default", available: false })}>مسح الفلاتر<X /></Button>}
    <div className="grid grid-cols-2 gap-3 px-3 sm:grid-cols-3 lg:grid-cols-4">
      {ordered.map((p) => {
        const fav = favs.products.some((f) => f.id === p._id);
        return <article key={p._id} className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm">
          <div className="relative aspect-square bg-card">
            <Button variant="ghost" aria-label={`عرض ${p.name}`} onClick={() => onOpen(p)} className="size-full rounded-none p-3">{p.image ? <img src={p.image} alt={p.name} loading="lazy" className="size-full object-contain" /> : <Package className="text-muted-foreground" />}</Button>
            <Button variant="outline" size="icon" className="absolute bottom-2 start-2 size-10 rounded-full bg-card shadow-sm" aria-label={fav ? "إزالة من المفضلة" : "إضافة للمفضلة"} aria-pressed={fav} onClick={() => favorites.toggleProduct({ id: p._id, storeId: store._id, name: p.name, price: p.price, image: p.image })}><Heart className={fav ? "fill-destructive text-destructive" : "text-muted-foreground"} /></Button>
          </div>
          <div className="flex flex-1 flex-col gap-2 p-3"><p className="truncate text-[11px] text-muted-foreground">{p.category}</p><h2 className="min-h-16 line-clamp-3 text-sm font-semibold leading-6">{p.name}</h2><p className="min-h-8 line-clamp-2 text-xs text-muted-foreground">{p.description || " "}</p><p className="mt-auto break-words text-lg font-bold text-foreground">{formatEGP(p.price)}</p><Button className="h-auto min-h-11 w-full gap-1 whitespace-normal px-1 text-xs" disabled={p.isAvailable === false || !store.isOpen} onClick={() => onAdd(p)}><Plus />{p.isAvailable === false ? "غير متاح" : !store.isOpen ? "المتجر مغلق" : "أضف للسلة"}</Button></div>
        </article>;
      })}
    </div>
    {products.length === 0 && <p className="py-12 text-center text-muted-foreground">لا توجد منتجات مطابقة لبحثك.</p>}
    {panel && <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40" onClick={() => setPanel(null)}><div role="dialog" aria-modal="true" aria-label={panel === "sort" ? "ترتيب" : "تصفية"} className="w-full max-w-lg rounded-t-lg bg-card p-5" onClick={(e) => e.stopPropagation()}><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">{panel === "sort" ? "ترتيب" : "تصفية"}</h2><Button variant="ghost" size="icon" aria-label="إغلاق" onClick={() => setPanel(null)}><X /></Button></div><div className="grid gap-3">{panel === "sort" ? sorts.map((s) => <Button key={s.key} variant={sort === s.key ? "secondary" : "ghost"} onClick={() => { onSearch({ sort: s.key }); setPanel(null); }}>{s.label}</Button>) : <label className="flex items-center gap-3 py-3"><input type="checkbox" checked={available} onChange={() => onSearch({ available: !available })} className="size-5 accent-primary" />المتاح فقط</label>}<Button onClick={() => setPanel(null)}>عرض المنتجات</Button></div></div></div>}
  </div>;
}