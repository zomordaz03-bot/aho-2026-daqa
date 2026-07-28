import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Address, Zone } from "@/lib/types";
import { useMe } from "@/lib/auth";
import { cartActions, useCart, cartSubtotal, cartCount } from "@/lib/cart";
import { formatEGP } from "@/lib/format";
import { Trash2, Minus, Plus, MapPin, ShoppingCart } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export const Route = createFileRoute("/_app/cart")({
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const { data: me } = useMe();
  const nav = useNavigate();
  const [notes, setNotes] = useState("");
  const [addressId, setAddressId] = useState<string | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);

  // Highlight + scroll to the item that was just added
  useEffect(() => {
    if (!cart.lastAddedKey) return;
    setHighlightKey(cart.lastAddedKey);
    cartActions.clearHighlight();
  }, [cart.lastAddedKey]);

  useEffect(() => {
    if (!highlightKey) return;
    highlightRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const t = setTimeout(() => setHighlightKey(null), 3500);
    return () => clearTimeout(t);
  }, [highlightKey]);

  const storeQ = useQuery({
    queryKey: ["store-cart", cart.storeId],
    queryFn: () =>
      api<{ store: { deliveryFee: number; minOrder?: number; name: string } }>(
        `/customer/stores/${cart.storeId}`
      ),
    enabled: !!cart.storeId,
  });

  const subtotal = useMemo(() => cartSubtotal(cart.items), [cart.items]);
  const deliveryFee = storeQ.data?.store.deliveryFee ?? 0;
  const total = subtotal + deliveryFee;

  const defaultAddr = me?.addresses?.find((a) => a.isDefault) || me?.addresses?.[0];
  const activeAddrId = addressId || defaultAddr?._id;

  const place = useMutation({
    mutationFn: async () => {
      if (!cart.storeId || !activeAddrId) throw new Error("بيانات ناقصة");
      return api("/customer/orders", {
        method: "POST",
        body: JSON.stringify({
          storeId: cart.storeId,
          addressId: activeAddrId,
          notes: notes || undefined,
          items: cart.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            selectedOptions: i.selectedOptions,
          })),
        }),
      });
    },
    onSuccess: () => {
      cartActions.clear();
      nav({ to: "/orders" });
    },
  });

  if (cart.items.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-8 text-center">
        <div className="h-24 w-24 rounded-full bg-[var(--brand)]/10 flex items-center justify-center mb-4">
          <ShoppingCart className="h-10 w-10 text-[var(--brand)]" />
        </div>
        <h2 className="text-lg font-bold">سلتك فارغة</h2>
        <p className="text-sm text-muted-foreground mt-2">
          اكتشف المتاجر وأضف أصنافك المفضلة إلى السلة.
        </p>
        <Link
          to="/home"
          className="mt-6 h-11 px-6 rounded-xl bg-[var(--brand)] text-white font-bold shadow-brand flex items-center"
        >
          تصفح المتاجر
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-4">
      <header className="bg-brand-gradient text-white px-5 pt-6 pb-6 rounded-b-3xl">
        <h1 className="text-lg font-bold">السلة</h1>
        {storeQ.data && (
          <p className="text-sm text-white/85 mt-1">
            من {storeQ.data.store.name} · {cartCount(cart.items)} صنف
          </p>
        )}
      </header>

      <section className="px-5 mt-4 space-y-2">
        {cart.items.map((item, i) => {
          const itemKey = cartActions.keyOf(item);
          const isNew = itemKey === highlightKey;
          return (
          <div
            key={i}
            ref={isNew ? highlightRef : undefined}
            className={`flex gap-3 bg-card rounded-2xl border p-3 transition-all duration-500 ${
              isNew
                ? "border-[var(--brand-accent)] ring-2 ring-[var(--brand-accent)]/40 bg-[var(--brand-accent)]/5"
                : "border-border"
            }`}
          >
            <div className="w-16 h-16 rounded-lg bg-muted overflow-hidden shrink-0">
              {item.image && <img src={item.image} className="w-full h-full object-cover" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between gap-2">
                <h3 className="font-bold text-sm">
                  {item.name}
                  {isNew && (
                    <span className="ms-2 align-middle text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--brand-accent)] text-white">
                      تمت الإضافة الآن
                    </span>
                  )}
                </h3>
                <button
                  onClick={() => cartActions.updateQty(i, 0)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {item.selectedOptions.length > 0 && (
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                  {item.selectedOptions.join(" · ")}
                </p>
              )}
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-1 bg-muted rounded-full">
                  <button
                    onClick={() => cartActions.updateQty(i, item.quantity - 1)}
                    className="h-7 w-7 flex items-center justify-center"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                  <button
                    onClick={() => cartActions.updateQty(i, item.quantity + 1)}
                    className="h-7 w-7 flex items-center justify-center"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <span className="font-bold text-sm text-[var(--brand)]">
                  {formatEGP((item.price + item.extraPrice) * item.quantity)}
                </span>
              </div>
            </div>
          </div>
          );
        })}
      </section>

      {/* Address */}
      <section className="px-5 mt-5">
        <h2 className="text-sm font-bold mb-2 flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-[var(--brand-accent)]" />
          عنوان التوصيل
        </h2>
        {(!me?.addresses || me.addresses.length === 0) ? (
          <Link
            to="/profile"
            className="block p-4 rounded-2xl border-2 border-dashed border-border text-center text-sm text-muted-foreground"
          >
            أضف عنوان توصيل من الملف الشخصي
          </Link>
        ) : (
          <div className="space-y-2">
            {me.addresses.map((a) => {
              const active = a._id === activeAddrId;
              const zoneName = typeof a.zoneId === "object" ? (a.zoneId as Zone).nameAr : "";
              return (
                <button
                  key={a._id}
                  onClick={() => setAddressId(a._id)}
                  className={`w-full text-right p-3 rounded-xl border transition ${
                    active ? "border-[var(--brand)] bg-[var(--brand)]/5" : "border-border bg-card"
                  }`}
                >
                  <div className="font-bold text-sm">
                    {a.label || "عنوان"} {zoneName && <span className="text-muted-foreground font-normal">· {zoneName}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{a.line1}</div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Notes */}
      <section className="px-5 mt-5">
        <h2 className="text-sm font-bold mb-2">ملاحظات (اختياري)</h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="مثال: بدون بصل، دوّر على البواب..."
          className="w-full bg-card border border-border rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40 min-h-[70px]"
        />
      </section>

      {/* Summary */}
      <section className="px-5 mt-5">
        <div className="bg-card rounded-2xl border border-border p-4 space-y-2 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>الإجمالي الفرعي</span>
            <span>{formatEGP(subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>رسوم التوصيل</span>
            <span>{formatEGP(deliveryFee)}</span>
          </div>
          <div className="h-px bg-border my-1" />
          <div className="flex justify-between font-bold text-base">
            <span>الإجمالي</span>
            <span className="text-[var(--brand)]">{formatEGP(total)}</span>
          </div>
        </div>
      </section>

      {place.isError && (
        <p className="mx-5 mt-3 text-sm text-destructive">
          {(place.error as Error)?.message || "تعذر إتمام الطلب"}
        </p>
      )}

      <div className="px-5 mt-5">
        <button
          onClick={() => place.mutate()}
          disabled={place.isPending || !activeAddrId}
          className="w-full h-12 rounded-xl bg-[var(--brand)] text-white font-bold shadow-brand disabled:opacity-50"
        >
          {place.isPending ? "جاري إرسال الطلب..." : `أكد الطلب · ${formatEGP(total)}`}
        </button>
      </div>
    </div>
  );
}
