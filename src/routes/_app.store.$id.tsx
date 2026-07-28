import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { ErrorState } from "@/components/Skeletons";
import type { Store, Product } from "@/lib/types";
import { formatEGP } from "@/lib/format";
import { ArrowRight, Clock, Store as StoreIcon, Plus, X } from "lucide-react";
import { useState, useMemo } from "react";
import { cartActions, useCart, cartCount, cartSubtotal } from "@/lib/cart";

export const Route = createFileRoute("/_app/store/$id")({
  component: StorePage,
});

function StorePage() {
  const { id } = Route.useParams();
  const nav = useNavigate();

  const q = useQuery({
    queryKey: ["store", id],
    queryFn: () => api<{ store: Store; menu: Record<string, Product[]> }>(`/customer/stores/${id}`),
  });

  const [openProduct, setOpenProduct] = useState<Product | null>(null);
  const cart = useCart();

  const cartTotals = useMemo(() => ({
    count: cartCount(cart.items),
    subtotal: cartSubtotal(cart.items),
    forThisStore: cart.storeId === id,
  }), [cart, id]);

  if (q.isLoading) {
    return (
      <div className="p-5 space-y-4">
        <div className="h-40 bg-muted rounded-2xl animate-pulse" />
        <div className="h-6 bg-muted rounded w-1/2 animate-pulse" />
        <div className="h-20 bg-muted rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (q.isError || !q.data) {
    return (
      <div className="p-5">
        <ErrorState
          title="تعذر تحميل بيانات المتجر"
          message={q.error instanceof ApiError ? q.error.message : undefined}
          retrying={q.isFetching}
          onRetry={() => q.refetch()}
        />
      </div>
    );
  }

  const { store, menu } = q.data;
  const categories = Object.keys(menu);

  return (
    <div>
      {/* Cover */}
      <div className="relative h-44 bg-brand-gradient">
        {store.cover && (
          <img src={store.cover} alt="" className="w-full h-full object-cover opacity-90" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <button
          onClick={() => nav({ to: "/home" })}
          className="absolute top-5 right-5 h-9 w-9 rounded-full bg-white/95 flex items-center justify-center shadow"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Store info card */}
      <div className="px-5 -mt-14 relative z-10">
        <div className="bg-card border border-border rounded-2xl p-4 shadow-brand">
          <div className="flex gap-3">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0 -mt-8 border-4 border-card">
              {store.logo ? (
                <img src={store.logo} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[var(--brand)]">
                  <StoreIcon className="h-6 w-6" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h1 className="text-lg font-bold">{store.name}</h1>
              {store.description && (
                <p className="text-xs text-muted-foreground line-clamp-1">{store.description}</p>
              )}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs">
            <span className={`px-2 py-1 rounded-full font-semibold ${store.isOpen ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
              {store.isOpen ? "مفتوح" : "مغلق"}
            </span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <Clock className="h-3 w-3" />
              {store.etaMinutes || 30} دقيقة
            </span>
            <span className="text-muted-foreground">توصيل {formatEGP(store.deliveryFee)}</span>
          </div>
        </div>
      </div>

      {/* Menu */}
      <div className="px-5 mt-6 pb-24">
        {categories.length === 0 && (
          <p className="text-center text-muted-foreground py-12">القائمة فارغة حالياً.</p>
        )}
        {categories.map((cat) => (
          <section key={cat} className="mb-6">
            <h2 className="text-base font-bold mb-3 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-accent)]" />
              {cat}
            </h2>
            <div className="grid gap-3">
              {menu[cat].map((p) => (
                <button
                  key={p._id}
                  onClick={() => p.isAvailable && setOpenProduct(p)}
                  disabled={!p.isAvailable}
                  className="flex gap-3 bg-card rounded-2xl border border-border p-3 text-right disabled:opacity-50 hover:border-[var(--brand)]/40 transition"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm">{p.name}</h3>
                    {p.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{p.description}</p>
                    )}
                    <p className="mt-2 text-sm font-bold text-[var(--brand)]">{formatEGP(p.price)}</p>
                  </div>
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-muted shrink-0">
                    {p.image && <img src={p.image} alt="" className="w-full h-full object-cover" />}
                    {p.isAvailable && (
                      <div className="absolute bottom-1 left-1 h-7 w-7 rounded-full bg-[var(--brand)] text-white flex items-center justify-center shadow-brand">
                        <Plus className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Cart footer */}
      {cartTotals.forThisStore && cartTotals.count > 0 && (
        <Link
          to="/cart"
          className="fixed bottom-20 inset-x-0 mx-auto max-w-md px-5 z-30"
        >
          <div className="flex items-center justify-between bg-[var(--brand)] text-white rounded-2xl shadow-brand px-4 py-3">
            <span className="font-bold text-sm">{cartTotals.count} عنصر · اعرض السلة</span>
            <span className="font-bold">{formatEGP(cartTotals.subtotal)}</span>
          </div>
        </Link>
      )}

      {openProduct && (
        <ProductSheet
          product={openProduct}
          storeId={id}
          onClose={() => setOpenProduct(null)}
        />
      )}
    </div>
  );
}

function ProductSheet({
  product,
  storeId,
  onClose,
}: {
  product: Product;
  storeId: string;
  onClose: () => void;
}) {
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const cart = useCart();

  const toggleChoice = (groupTitle: string, label: string, max: number) => {
    setSelected((prev) => {
      const cur = prev[groupTitle] || [];
      if (cur.includes(label)) {
        return { ...prev, [groupTitle]: cur.filter((l) => l !== label) };
      }
      if (max === 1) return { ...prev, [groupTitle]: [label] };
      if (cur.length >= max) return prev;
      return { ...prev, [groupTitle]: [...cur, label] };
    });
  };

  const extraPrice = useMemo(() => {
    let total = 0;
    (product.options || []).forEach((opt) => {
      const chosen = selected[opt.title] || [];
      opt.choices.forEach((c) => {
        if (chosen.includes(c.label)) total += c.extraPrice;
      });
    });
    return total;
  }, [product, selected]);

  const allSelectedLabels = useMemo(
    () => Object.values(selected).flat(),
    [selected]
  );

  const requiredMissing = (product.options || []).some(
    (o) => o.required && !(selected[o.title]?.length)
  );

  const differentStore = cart.storeId && cart.storeId !== storeId && cart.items.length > 0;

  const add = () => {
    if (requiredMissing) return;
    if (differentStore) {
      if (!confirm("سلتك تحتوي على أصناف من متجر آخر. هل تريد استبدالها بأصناف هذا المتجر؟")) return;
    }
    cartActions.addItem(storeId, product, qty, allSelectedLabels, extraPrice);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end" onClick={onClose}>
      <div
        className="w-full max-w-md mx-auto bg-card rounded-t-3xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {product.image && (
          <div className="h-52 bg-muted relative">
            <img src={product.image} alt="" className="w-full h-full object-cover" />
            <button
              onClick={onClose}
              className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white flex items-center justify-center shadow"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        <div className="p-5 overflow-y-auto flex-1">
          <h2 className="text-xl font-bold">{product.name}</h2>
          <p className="mt-1 text-lg font-bold text-[var(--brand)]">
            {formatEGP(product.price)}
          </p>
          {product.description && (
            <p className="mt-3 text-sm text-muted-foreground">{product.description}</p>
          )}

          {(product.options || []).map((opt) => (
            <div key={opt.title} className="mt-5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">{opt.title}</h3>
                <span className="text-xs text-muted-foreground">
                  {opt.required ? "مطلوب" : "اختياري"}
                  {opt.maxChoices && opt.maxChoices > 1 && ` · حتى ${opt.maxChoices}`}
                </span>
              </div>
              <div className="mt-2 space-y-2">
                {opt.choices.map((c) => {
                  const active = (selected[opt.title] || []).includes(c.label);
                  return (
                    <button
                      key={c.label}
                      onClick={() => toggleChoice(opt.title, c.label, opt.maxChoices || 1)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border transition ${
                        active ? "border-[var(--brand)] bg-[var(--brand)]/5" : "border-border bg-background"
                      }`}
                    >
                      <span className="text-sm font-medium">{c.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {c.extraPrice > 0 ? `+${formatEGP(c.extraPrice)}` : "مجاناً"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border p-4 flex items-center gap-3">
          <div className="flex items-center bg-muted rounded-full">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="h-10 w-10 font-bold text-lg"
            >−</button>
            <span className="w-8 text-center font-bold">{qty}</span>
            <button
              onClick={() => setQty((q) => q + 1)}
              className="h-10 w-10 font-bold text-lg"
            >+</button>
          </div>
          <button
            onClick={add}
            disabled={requiredMissing}
            className="flex-1 h-12 rounded-xl bg-[var(--brand)] text-white font-bold shadow-brand disabled:opacity-50 flex items-center justify-center gap-2"
          >
            أضف للسلة · {formatEGP((product.price + extraPrice) * qty)}
          </button>
        </div>
      </div>
    </div>
  );
}
