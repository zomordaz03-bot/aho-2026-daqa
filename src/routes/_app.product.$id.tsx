import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { Product, Store } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { ErrorState, EmptyState } from "@/components/Skeletons";
import { formatEGP } from "@/lib/format";
import { cartActions, useCart } from "@/lib/cart";
import { favorites, useFavorites } from "@/lib/favorites";
import { smartProductImage, productGallery } from "@/lib/images";
import { Heart, Minus, Plus, ShoppingBag, PackageX, Star } from "lucide-react";

const searchSchema = z.object({
  store: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/_app/product/$id")({
  head: () => ({
    meta: [
      { title: "تفاصيل الصنف — AHO" },
      {
        name: "description",
        content: "شوف تفاصيل الصنف والإضافات والسعر وأضفه لسلتك من تطبيق AHO.",
      },
      { property: "og:title", content: "تفاصيل الصنف — AHO" },
      { property: "og:description", content: "اختر الإضافات والكمية وأضف الصنف للسلة بسرعة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: zodValidator(searchSchema),
  component: ProductPage,
  errorComponent: ({ error }) => (
    <div className="p-5">
      <ErrorState
        title="تعذر عرض الصنف"
        message={error instanceof Error ? error.message : "حصلت مشكلة، حاول تاني"}
      />
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-5">
      <EmptyState title="الصنف غير موجود" message="ممكن يكون اتشال من المتجر." />
    </div>
  ),
});

function ProductPage() {
  const { id } = Route.useParams();
  const { store: storeId } = Route.useSearch();
  const cart = useCart();
  const favs = useFavorites();

  const q = useQuery({
    queryKey: ["store", storeId],
    queryFn: () =>
      api<{ store: Store; menu: Record<string, Product[]> }>(`/customer/stores/${storeId}`),
    enabled: Boolean(storeId),
    staleTime: 5 * 60 * 1000,
  });

  const store = q.data?.store;
  const product = useMemo(() => {
    const menu = q.data?.menu || {};
    for (const items of Object.values(menu)) {
      const found = items.find((p) => p._id === id);
      if (found) return found;
    }
    return undefined;
  }, [q.data, id]);

  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [activeImg, setActiveImg] = useState(0);

  const gallery = useMemo(
    () => (product ? productGallery(product as never, store) : []),
    [product, store],
  );

  const extraPrice = useMemo(() => {
    let total = 0;
    (product?.options || []).forEach((opt) => {
      const chosen = selected[opt.title] || [];
      opt.choices.forEach((c) => {
        if (chosen.includes(c.label)) total += c.extraPrice;
      });
    });
    return total;
  }, [product, selected]);

  const requiredMissing = (product?.options || []).some(
    (o) => o.required && !selected[o.title]?.length,
  );

  const toggleChoice = (title: string, label: string, max: number) =>
    setSelected((prev) => {
      const cur = prev[title] || [];
      if (cur.includes(label)) return { ...prev, [title]: cur.filter((l) => l !== label) };
      if (max === 1) return { ...prev, [title]: [label] };
      if (cur.length >= max) return prev;
      return { ...prev, [title]: [...cur, label] };
    });

  if (!storeId) {
    return (
      <div className="pb-10">
        <PageHeader title="تفاصيل الصنف" />
        <div className="px-5">
          <EmptyState
            icon={<PackageX className="h-7 w-7 text-[var(--brand)]" />}
            title="بيانات الصنف ناقصة"
            message="افتح الصنف من داخل صفحة المتجر."
            action={
              <Link
                to="/restaurants"
                search={{ q: "", type: "all", category: "", open: false }}
                className="rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand"
              >
                تصفح المتاجر
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (q.isLoading) {
    return (
      <div className="pb-10">
        <PageHeader title="تفاصيل الصنف" />
        <div className="space-y-4 px-5">
          <div className="h-60 animate-pulse rounded-3xl bg-muted" />
          <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-24 animate-pulse rounded-3xl bg-muted" />
        </div>
      </div>
    );
  }

  if (q.isError) {
    return (
      <div className="pb-10">
        <PageHeader title="تفاصيل الصنف" />
        <div className="px-5">
          <ErrorState
            title="تعذر تحميل الصنف"
            message={q.error instanceof ApiError ? q.error.message : undefined}
            retrying={q.isFetching}
            onRetry={() => q.refetch()}
          />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pb-10">
        <PageHeader title="تفاصيل الصنف" />
        <div className="px-5">
          <EmptyState
            icon={<PackageX className="h-7 w-7 text-[var(--brand)]" />}
            title="الصنف مش موجود"
            message="ممكن يكون اتشال من المنيو."
            action={
              <Link
                to="/store/$id"
                params={{ id: storeId }}
                search={{ q: "", cat: "", sort: "default", available: false }}
                className="rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand"
              >
                رجوع للمتجر
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const isFav = favs.products.some((p) => p.id === product._id);
  const unit = product.price + extraPrice;
  const differentStore = cart.storeId && cart.storeId !== storeId && cart.items.length > 0;

  const add = () => {
    if (requiredMissing || !product.isAvailable) return;
    if (differentStore && !confirm("سلتك فيها أصناف من متجر تاني. تحب نستبدلها؟")) return;
    cartActions.addItem(storeId, product, qty, Object.values(selected).flat(), extraPrice);
    toast.success(`تمت إضافة ${product.name} إلى السلة`, {
      description: formatEGP(unit * qty),
      action: {
        label: "تراجع",
        onClick: () => cartActions.undoLastAdd(),
      },
    });
  };

  return (
    <div className="pb-32">
      <PageHeader
        title={product.name}
        subtitle={store?.name}
        action={
          <button
            aria-label="المفضلة"
            aria-pressed={isFav}
            onClick={() =>
              favorites.toggleProduct({
                id: product._id,
                storeId,
                name: product.name,
                price: product.price,
                image: smartProductImage(product as never, store as never),
              })
            }
            className="flex h-9 w-9 items-center justify-center rounded-full bg-muted"
          >
            <Heart
              className={`h-4 w-4 ${isFav ? "fill-[var(--brand-accent)] text-[var(--brand-accent)]" : ""}`}
            />
          </button>
        }
      />

      <div className="px-5">
        <div className="overflow-hidden rounded-3xl border border-border bg-card">
          <img
            src={gallery[activeImg] || smartProductImage(product as never, store as never)}
            alt={product.name}
            className="h-64 w-full object-cover"
          />
          {gallery.length > 1 && (
            <div className="scrollbar-hide flex gap-2 overflow-x-auto p-3">
              {gallery.map((g, i) => (
                <button
                  key={g + i}
                  onClick={() => setActiveImg(i)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 ${
                    i === activeImg ? "border-[var(--brand)]" : "border-transparent"
                  }`}
                >
                  <img src={g} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 text-lg font-black">{product.name}</h2>
            <span className="shrink-0 text-lg font-black text-[var(--brand)]">
              {formatEGP(product.price)}
            </span>
          </div>
          {product.description && (
            <p className="mt-1.5 text-sm text-muted-foreground">{product.description}</p>
          )}
          <div className="mt-2 flex items-center gap-3 text-[11px] font-bold text-muted-foreground">
            <span className="flex items-center gap-1 text-[var(--brand-accent)]">
              <Star className="h-3.5 w-3.5 fill-current" /> {(store?.rating ?? 4.6).toFixed(1)}
            </span>
            <span>{product.category}</span>
            {!product.isAvailable && (
              <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-destructive">
                غير متاح حالياً
              </span>
            )}
          </div>
        </div>

        {(product.options || []).map((opt) => {
          const max = opt.maxChoices ?? 1;
          const chosen = selected[opt.title] || [];
          return (
            <section key={opt.title} className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-black">{opt.title}</h3>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {opt.required ? "مطلوب" : "اختياري"} · حتى {max}
                </span>
              </div>
              <div className="space-y-2">
                {opt.choices.map((c) => {
                  const active = chosen.includes(c.label);
                  return (
                    <button
                      key={c.label}
                      onClick={() => toggleChoice(opt.title, c.label, max)}
                      className={`flex w-full items-center justify-between rounded-2xl border p-3 text-sm font-bold transition ${
                        active
                          ? "border-[var(--brand)] bg-[var(--brand)]/5"
                          : "border-border bg-card"
                      }`}
                    >
                      <span>{c.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {c.extraPrice ? `+ ${formatEGP(c.extraPrice)}` : "مجاني"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-5xl px-5">
        <div className="flex items-center gap-3 rounded-3xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
          <div className="flex shrink-0 items-center gap-3 rounded-2xl bg-muted px-3 py-2">
            <button aria-label="ناقص" onClick={() => setQty((v) => Math.max(1, v - 1))}>
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-6 text-center text-sm font-black">{qty}</span>
            <button aria-label="زائد" onClick={() => setQty((v) => v + 1)}>
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={add}
            disabled={requiredMissing || !product.isAvailable}
            className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-gradient py-3 text-sm font-black text-white shadow-brand disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {requiredMissing ? "اختر الخيارات المطلوبة" : `أضف للسلة · ${formatEGP(unit * qty)}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
