import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PrescriptionScan } from "@/components/PrescriptionScan";
import type { Address, Store } from "@/lib/types";
import { useMe } from "@/lib/auth";
import { cartActions, useCart, cartSubtotal, cartCount } from "@/lib/cart";
import { usePromo, promoActions, promoDiscount } from "@/lib/promo";
import {
  addressSelection,
  useSelectedAddressId,
  estimateDelivery,
  formatEta,
  zoneNameOf,
} from "@/lib/delivery";
import { AddressForm } from "@/components/AddressForm";
import { formatEGP } from "@/lib/format";
import { usePlusSubscription } from "@/lib/plus";
import {
  Trash2,
  Minus,
  Plus,
  ShoppingCart,
  Users,
  TicketPercent,
  X,
  MapPin,
  Clock,
  Bike,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export const Route = createFileRoute("/_app/cart")({
  head: () => ({
    meta: [
      { title: "سلة المشتريات — AHO" },
      {
        name: "description",
        content: "راجع طلبك، عدّل الكميات وطبّق كود الخصم قبل إتمام الطلب من تطبيق AHO.",
      },
      { property: "og:title", content: "سلة المشتريات — AHO" },
      {
        property: "og:description",
        content: "راجع طلبك، عدّل الكميات وطبّق كود الخصم قبل إتمام الطلب من تطبيق AHO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const nav = useNavigate();
  const promo = usePromo();
  const { data: me } = useMe();
  const [code, setCode] = useState("");
  const [promoError, setPromoError] = useState<string | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);
  const [editing, setEditing] = useState<Address | null | undefined>(undefined);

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
    queryFn: () => api<{ store: Store }>(`/customer/stores/${cart.storeId}`),
    enabled: !!cart.storeId,
  });

  const addresses = me?.addresses ?? [];
  const selectedId = useSelectedAddressId();
  const activeAddress =
    addresses.find((a) => a._id === selectedId) ||
    addresses.find((a) => a.isDefault) ||
    addresses[0] ||
    null;

  const subtotal = useMemo(() => cartSubtotal(cart.items), [cart.items]);
  const store = storeQ.data?.store;
  const plusSub = usePlusSubscription().data ?? null;
  const preDiscountEst = estimateDelivery({ store, address: activeAddress, subtotal, plus: plusSub });
  const { discount, deliveryDiscount: rawDeliveryDiscount } = promoDiscount(
    promo,
    subtotal,
    preDiscountEst.fee,
  );
  const est = estimateDelivery({
    store,
    address: activeAddress,
    subtotal: Math.max(0, subtotal - discount),
    plus: plusSub,
  });
  const deliveryFee = est.fee;
  const deliveryDiscount = Math.min(rawDeliveryDiscount, deliveryFee);
  const tax = est.tax;
  const total = Math.max(0, subtotal - discount + deliveryFee - deliveryDiscount + tax);
  const savings = discount + deliveryDiscount;

  const [promoLoading, setPromoLoading] = useState(false);
  const [promoSuccess, setPromoSuccess] = useState<string | null>(null);
  const applyPromo = async () => {
    if (promoLoading) return;
    setPromoLoading(true);
    setPromoError(null);
    setPromoSuccess(null);
    const res = await promoActions.applyRemote(code, subtotal, deliveryFee, cart.storeId);
    setPromoLoading(false);
    if (res.ok) {
      setPromoError(null);
      setPromoSuccess(`تم تطبيق ${res.promo.code} · ${res.promo.label}`);
      setCode("");
    } else {
      setPromoSuccess(null);
      setPromoError(res.error);
    }
  };

  if (cart.items.length === 0 && !cart.prescription) {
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

      {store?.type === "pharmacy" && cart.storeId && <div className="px-5 mt-4"><PrescriptionScan storeId={cart.storeId} /></div>}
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

      {/* Delivery address + dynamic estimate */}
      <section className="px-5 mt-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[var(--brand-accent)]" />
            التوصيل إلى
          </h2>
          {editing === undefined && (
            <button
              onClick={() => setEditing(null)}
              className="text-xs text-[var(--brand)] font-bold flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              عنوان جديد
            </button>
          )}
        </div>

        {addresses.length === 0 && editing === undefined && (
          <button
            onClick={() => setEditing(null)}
            className="w-full p-4 rounded-2xl border-2 border-dashed border-border text-sm text-muted-foreground"
          >
            أضف عنوان التوصيل لحساب الشحن والوقت
          </button>
        )}

        {addresses.length > 0 && (
          <div className="space-y-2">
            {addresses.map((a) => {
              const active = a._id === activeAddress?._id;
              const zoneName = zoneNameOf(a.zoneId);
              return (
                <div
                  key={a._id}
                  className={`flex items-center gap-2 rounded-xl border p-3 transition ${
                    active
                      ? "border-[var(--brand)] bg-[var(--brand)]/5 ring-2 ring-[var(--brand)]/20"
                      : "border-border bg-card"
                  }`}
                >
                  <button
                    onClick={() => addressSelection.set(a._id)}
                    className="flex-1 min-w-0 text-right"
                  >
                    <div className="font-bold text-sm truncate">
                      {a.label || "عنوان"}
                      {zoneName && (
                        <span className="text-muted-foreground font-normal"> · {zoneName}</span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">{a.line1}</div>
                  </button>
                  <button
                    onClick={() => setEditing(a)}
                    aria-label="تعديل العنوان"
                    className="h-8 w-8 shrink-0 rounded-lg bg-muted flex items-center justify-center text-[var(--brand)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {editing !== undefined && (
          <AddressForm
            address={editing}
            onCancel={() => setEditing(undefined)}
            onDone={(saved) => {
              if (saved?._id) addressSelection.set(saved._id);
              setEditing(undefined);
            }}
          />
        )}

        {/* Dynamic estimate */}
        <div className="mt-3 rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand)]/5 p-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-1.5 font-bold">
              <Clock className="h-4 w-4 text-[var(--brand)]" />
              {storeQ.isLoading ? "جاري الحساب..." : formatEta(est)}
            </span>
            <span className="flex items-center gap-1.5 font-bold text-[var(--brand)]">
              <Bike className="h-4 w-4" />
              {formatEGP(deliveryFee)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">{est.note}</p>
        </div>
      </section>

      {/* Group order entry */}

      <section className="px-5 mt-5">
        <Link
          to="/group-order"
          className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--brand-accent)]/15">
            <Users className="h-5 w-5 text-[var(--brand-accent)]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold">الطلب الجماعي</span>
            <span className="block text-[11px] font-semibold text-muted-foreground">
              اطلبوا مع بعض من نفس المتجر وادفع مرة واحدة
            </span>
          </span>
        </Link>
      </section>

      {/* Promo code */}


      <section className="px-5 mt-5">
        <h2 className="text-sm font-bold mb-2 flex items-center gap-1.5">
          <TicketPercent className="h-4 w-4 text-[var(--brand-accent)]" />
          كود الخصم
        </h2>
        {promo ? (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-emerald-600">{promo.code}</p>
                  <p className="text-xs text-muted-foreground truncate">{promo.label}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-bold text-emerald-600">- {formatEGP(savings)}</span>
                <button
                  onClick={() => {
                    promoActions.remove();
                    setPromoSuccess(null);
                  }}
                  className="h-7 w-7 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground"
                  aria-label="إزالة الكود"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-emerald-500/20 space-y-1 text-[11px] text-muted-foreground">
              <div className="flex justify-between">
                <span>خصم على الأصناف</span>
                <span className="font-bold text-emerald-600">- {formatEGP(discount)}</span>
              </div>
              <div className="flex justify-between">
                <span>خصم التوصيل</span>
                <span className="font-bold text-emerald-600">- {formatEGP(deliveryDiscount)}</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setPromoError(null);
                  setPromoSuccess(null);
                }}
                onKeyDown={(e) => e.key === "Enter" && applyPromo()}
                placeholder="مثال: AHO10"
                aria-label="كود الخصم"
                aria-invalid={Boolean(promoError)}
                disabled={promoLoading}
                className={`flex-1 h-11 bg-card border rounded-xl px-3 text-sm tracking-wider uppercase focus:outline-none focus:ring-2 disabled:opacity-60 ${
                  promoError
                    ? "border-destructive focus:ring-destructive/30"
                    : "border-border focus:ring-[var(--brand)]/40"
                }`}
              />
              <button
                onClick={applyPromo}
                disabled={promoLoading || !code.trim()}
                className="h-11 px-5 rounded-xl bg-[var(--brand)] text-white text-sm font-bold shadow-brand disabled:opacity-60 flex items-center gap-1.5"
              >
                {promoLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {promoLoading ? "جارٍ التحقق..." : "تطبيق"}
              </button>
            </div>
            {promoError && (
              <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {promoError}
              </p>
            )}
            {promoSuccess && (
              <p
                role="status"
                className="mt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-600"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {promoSuccess}
              </p>
            )}
            <p className="mt-2 text-[11px] text-muted-foreground">
              أكواد متاحة: AHO10 · WELCOME · FREEDELIVERY
            </p>
          </>
        )}
      </section>

      {/* Summary */}
      <section className="px-5 mt-5">
        <div className="bg-card rounded-2xl border border-border p-4 space-y-2 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>الإجمالي الفرعي</span>
            <span>{formatEGP(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-emerald-600 font-bold">
              <span>خصم ({promo?.code})</span>
              <span>- {formatEGP(discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-muted-foreground">
            <span>
              رسوم التوصيل
              {est.zoneName && <span className="text-[11px]"> · {est.zoneName}</span>}
            </span>
            {deliveryDiscount > 0 ? (
              <span>
                <span className="line-through opacity-60">{formatEGP(deliveryFee)}</span>{" "}
                <span className="text-emerald-600 font-bold">مجاني</span>
              </span>
            ) : (
              <span>{formatEGP(deliveryFee)}</span>
            )}
          </div>
          {est.tierName && (
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>
                نطاق التوصيل · {est.tierName}
                {est.hubName && ` · هَب ${est.hubName}`}
              </span>
              <span>{est.distanceKm != null ? `~${Math.round(est.distanceKm)} كم` : ""}</span>
            </div>
          )}
          {est.outOfRange && (
            <p className="text-[11px] font-bold text-destructive">{est.note}</p>
          )}
          {est.plusDiscount > 0 && (
            <div className="flex justify-between text-emerald-600 font-bold">
              <span>خصم AHO Plus على التوصيل</span>
              <span>- {formatEGP(est.plusDiscount)}</span>
            </div>
          )}
          {est.plusRemaining > 0 && (
            <p className="text-[11px] text-[var(--brand)]">
              كمّل {formatEGP(est.plusRemaining)} وخلي التوصيل مجاني مع AHO Plus
            </p>
          )}
          {est.zoneSurcharge > 0 && (
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>منها رسوم مسافة إضافية</span>
              <span>{formatEGP(est.zoneSurcharge)}</span>
            </div>
          )}

          <div className="flex justify-between text-muted-foreground">
            <span>ضريبة القيمة المضافة (14% على التوصيل)</span>
            <span>{formatEGP(tax)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>وقت التوصيل المتوقع</span>
            <span>{formatEta(est)}</span>
          </div>
          <div className="h-px bg-border my-1" />

          <div className="flex justify-between font-bold text-base">
            <span>الإجمالي</span>
            <span className="text-[var(--brand)]">{cart.prescription && !cart.items.length ? "بعد مراجعة الصيدلي" : formatEGP(total)}</span>
          </div>
          {savings > 0 && (
            <p className="text-xs font-bold text-emerald-600">
              وفّرت {formatEGP(savings)} في هذا الطلب 🎉
            </p>
          )}
        </div>
      </section>

      <div className="px-5 mt-5">
        {!activeAddress && (
          <p className="mb-2 text-xs text-muted-foreground text-center">
            أضف عنوان التوصيل لعرض الرسوم والوقت النهائي
          </p>
        )}
        <button
          onClick={() => nav({ to: "/checkout" })}
          className="w-full h-12 rounded-xl bg-[var(--brand)] text-white font-bold shadow-brand"
        >
          {cart.prescription && !cart.items.length ? "متابعة طلب الروشتة" : `متابعة لإتمام الطلب · ${formatEGP(total)}`}
        </button>
      </div>
    </div>
  );
}
