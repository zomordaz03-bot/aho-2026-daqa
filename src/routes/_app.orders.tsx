import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { OrderTracker } from "@/components/OrderTracker";
import { OrderChat } from "@/components/OrderChat";
import { Button } from "@/components/ui/button";

import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { ErrorState } from "@/components/Skeletons";
import type { Order, Store } from "@/lib/types";
import { formatEGP } from "@/lib/format";
import { Package, ChevronLeft, MessageSquare, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/_app/orders")({
  validateSearch: (s: { track?: string }): { track?: string } => ({
    track: typeof s.track === "string" ? s.track : undefined,
  }),
  head: () => ({
    meta: [
      { title: "طلباتي — AHO" },
      {
        name: "description",
        content: "تابع حالة طلباتك لحظة بلحظة من الاستلام حتى التسليم عبر تطبيق AHO.",
      },
      { property: "og:title", content: "طلباتي — AHO" },
      {
        property: "og:description",
        content: "تابع حالة طلباتك لحظة بلحظة من الاستلام حتى التسليم عبر تطبيق AHO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrdersPage,
});

const STATUS_LABEL: Record<Order["status"], string> = {
  pending: "بانتظار التأكيد",
  accepted: "تم القبول",
  preparing: "قيد التجهيز",
  ready: "جاهز للاستلام",
  assigned: "تم تعيين كابتن",
  picked_up: "الكابتن استلم الطلب",
  on_the_way: "في الطريق",
  arrived: "الكابتن وصل",
  delivered: "تم التوصيل",
  cancelled: "ملغي",
};

const STATUS_COLOR: Record<Order["status"], string> = {
  pending: "bg-yellow-100 text-yellow-800",
  accepted: "bg-blue-100 text-blue-800",
  preparing: "bg-blue-100 text-blue-800",
  ready: "bg-purple-100 text-purple-800",
  assigned: "bg-indigo-100 text-indigo-800",
  picked_up: "bg-indigo-100 text-indigo-800",
  on_the_way: "bg-indigo-100 text-indigo-800",
  arrived: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

function OrdersPage() {
  const router = useRouter();
  const { track } = Route.useSearch();
  const [openId, setOpenId] = useState<string | null>(track ?? null);
  const [chatId, setChatId] = useState<string | null>(null);
  const canGoBack = typeof window !== "undefined" && window.history.length > 1;
  const q = useQuery({
    queryKey: ["orders"],
    queryFn: () => api<Order[] | { items?: Order[]; orders?: Order[]; data?: Order[] }>("/customer/orders"),
    refetchInterval: 8000,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  // Backend may return a bare array or a paginated envelope — normalise both.
  const raw = q.data as unknown;
  const orders: Order[] = Array.isArray(raw)
    ? raw
    : ((raw as { items?: Order[]; orders?: Order[]; data?: Order[] })?.items ??
       (raw as { orders?: Order[] })?.orders ??
       (raw as { data?: Order[] })?.data ??
       []);


  return (
    <div>
      <header className="bg-brand-gradient text-white px-5 pt-6 pb-6 rounded-b-3xl flex items-center gap-3">
        {canGoBack ? (
          <button
            type="button"
            onClick={() => router.history.back()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            aria-label="رجوع"
          >
            <ArrowLeft className="h-4 w-4 rotate-180" />
          </button>
        ) : (
          <Link
            to="/home"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            aria-label="رجوع"
          >
            <ArrowLeft className="h-4 w-4 rotate-180" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold">طلباتي</h1>
          <p className="text-sm text-white/85 mt-1">تتبع حالة طلباتك الحالية والسابقة</p>
        </div>
      </header>

      <div className="px-5 mt-4">
        {q.isLoading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 bg-muted rounded-2xl animate-pulse" />
            ))}
          </div>
        )}

        {q.isError && !q.isLoading && (
          <ErrorState
            title="تعذر تحميل الطلبات"
            message={q.error instanceof ApiError ? q.error.message : undefined}
            retrying={q.isFetching}
            onRetry={() => q.refetch()}
          />
        )}

        {!q.isLoading && !q.isError && orders.length === 0 && (
          <div className="text-center py-16">
            <div className="h-20 w-20 mx-auto rounded-full bg-[var(--brand)]/10 flex items-center justify-center">
              <Package className="h-9 w-9 text-[var(--brand)]" />
            </div>
            <p className="mt-4 font-bold">لا توجد طلبات بعد</p>
            <p className="text-sm text-muted-foreground mt-1">ابدأ طلبك الأول الآن!</p>
            <Link
              to="/home"
              className="inline-block mt-5 h-11 px-6 rounded-xl bg-[var(--brand)] text-white font-bold shadow-brand leading-[44px]"
            >
              تصفح المتاجر
            </Link>
          </div>
        )}

        <div className="space-y-3">
          {orders.map((o) => {
            const store = o.storeId && typeof o.storeId === "object" ? (o.storeId as Store) : null;
            const items = Array.isArray(o.items) ? o.items : [];
            return (
              <div key={o._id} className="bg-card border border-border rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm">{store?.name || "متجر"}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      #{o._id.slice(-6).toUpperCase()} ·{" "}
                      {new Date(o.createdAt).toLocaleDateString("ar-EG", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${STATUS_COLOR[o.status] ?? "bg-muted text-muted-foreground"}`}
                  >
                    {STATUS_LABEL[o.status] ?? "قيد المتابعة"}
                  </span>
                </div>

                <div className="mt-3 text-xs text-muted-foreground">
                  {items.slice(0, 2).map((it, i) => (
                    <div key={i}>
                      {it.quantity}× {it.name}
                    </div>
                  ))}
                  {items.length > 2 && <div>+ {items.length - 2} أصناف أخرى</div>}
                </div>

                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                  <span className="font-bold text-[var(--brand)]">{formatEGP(o.total)}</span>
                  <button
                    onClick={() => setOpenId(openId === o._id ? null : o._id)}
                    className="text-xs text-[var(--brand)] font-bold flex items-center gap-1"
                  >
                    {openId === o._id ? "إخفاء التتبع" : "تتبع الطلب"}
                    <ChevronLeft
                      className={`h-3 w-3 transition-transform ${openId === o._id ? "-rotate-90" : ""}`}
                    />
                  </button>
                </div>

                {openId === o._id && <OrderTracker orderId={o._id} />}
                <Button variant="ghost" className="mt-2 w-full text-primary" onClick={() => setChatId(chatId === o._id ? null : o._id)}>
                  <MessageSquare />{chatId === o._id ? "إغلاق المحادثة" : "محادثة المتجر"}
                </Button>
                {chatId === o._id && <OrderChat key={o._id} orderId={o._id} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
