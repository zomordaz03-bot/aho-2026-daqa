import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { formatEGP } from "@/lib/format";
import { fetchWalletTransactions, isCredit, txStatusLabel, txTypeLabel } from "@/lib/wallet";
import type { Order, Store } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { Receipt, Wallet, ChevronLeft, Inbox } from "lucide-react";

export const Route = createFileRoute("/_app/activity")({
  head: () => ({
    meta: [
      { title: "سجل المعاملات | AHO" },
      {
        name: "description",
        content: "سجل كامل لكل طلباتك وعمليات محفظة AHO Pay مع حالة كل عملية بالتفصيل.",
      },
      { property: "og:title", content: "سجل المعاملات | AHO" },
      {
        property: "og:description",
        content: "تابع كل الطلبات وعمليات الدفع والشحن في مكان واحد.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivityPage,
});

const ORDER_STATUS: Record<Order["status"], { label: string; tone: string }> = {
  pending: { label: "بانتظار التأكيد", tone: "bg-amber-500/10 text-amber-600" },
  accepted: { label: "تم القبول", tone: "bg-sky-500/10 text-sky-600" },
  preparing: { label: "قيد التحضير", tone: "bg-sky-500/10 text-sky-600" },
  ready: { label: "جاهز للاستلام", tone: "bg-indigo-500/10 text-indigo-600" },
  assigned: { label: "تم تعيين كابتن", tone: "bg-indigo-500/10 text-indigo-600" },
  picked_up: { label: "الكابتن استلم الطلب", tone: "bg-[var(--brand)]/10 text-[var(--brand)]" },
  on_the_way: { label: "في الطريق إليك", tone: "bg-[var(--brand)]/10 text-[var(--brand)]" },
  arrived: { label: "الكابتن وصل", tone: "bg-[var(--brand)]/10 text-[var(--brand)]" },

  delivered: { label: "تم التوصيل", tone: "bg-emerald-500/10 text-emerald-600" },
  cancelled: { label: "ملغي", tone: "bg-destructive/10 text-destructive" },
};

const FALLBACK_ORDER_STATUS = { label: "قيد المتابعة", tone: "bg-muted text-muted-foreground" };

const TX_TONE: Record<string, string> = {
  completed: "bg-emerald-500/10 text-emerald-600",
  pending: "bg-amber-500/10 text-amber-600",
  failed: "bg-destructive/10 text-destructive",
  held: "bg-indigo-500/10 text-indigo-600",
  refunded: "bg-sky-500/10 text-sky-600",
};

type Tab = "all" | "orders" | "wallet";

type Row =
  | { kind: "order"; id: string; at: number; order: Order }
  | {
      kind: "wallet";
      id: string;
      at: number;
      tx: Awaited<ReturnType<typeof fetchWalletTransactions>>[number];
    };

function fmtDate(d: string | number) {
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
}

function ActivityPage() {
  const [tab, setTab] = useState<Tab>("all");

  const ordersQ = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const raw = (await api("/customer/orders")) as unknown;
      const env = raw as { items?: Order[]; orders?: Order[]; data?: Order[] };
      return (Array.isArray(raw) ? raw : env?.items ?? env?.orders ?? env?.data ?? []) as Order[];
    },
    staleTime: 30_000,
  });

  const txQ = useQuery({
    queryKey: ["wallet-transactions"],
    queryFn: fetchWalletTransactions,
    staleTime: 30_000,
  });

  const rows = useMemo<Row[]>(() => {
    const list: Row[] = [];
    if (tab !== "wallet") {
      for (const o of ordersQ.data ?? []) {
        if (!o || typeof o !== "object") continue;
        const at = new Date(o.createdAt).getTime();
        list.push({ kind: "order", id: String(o._id ?? ""), at: Number.isFinite(at) ? at : 0, order: o });
      }
    }
    if (tab !== "orders") {
      for (const t of txQ.data ?? []) {
        if (!t || typeof t !== "object") continue;
        const at = new Date(t.createdAt).getTime();
        list.push({ kind: "wallet", id: String(t.id ?? ""), at: Number.isFinite(at) ? at : 0, tx: t });
      }
    }
    return list.sort((a, b) => b.at - a.at);
  }, [tab, ordersQ.data, txQ.data]);

  const loading = ordersQ.isLoading || txQ.isLoading;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <PageHeader title="سجل المعاملات" subtitle="كل الطلبات وعمليات AHO Pay في مكان واحد" />

      <div className="flex gap-2 px-4 pt-3">
        {(
          [
            ["all", "الكل"],
            ["orders", "الطلبات"],
            ["wallet", "المحفظة"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`h-9 rounded-full px-4 text-xs font-black transition ${
              tab === id
                ? "bg-[var(--brand)] text-white shadow-brand"
                : "border border-border bg-card text-muted-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-3 px-4 pt-4">
        {loading &&
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-card" />
          ))}

        {!loading && rows.length === 0 && (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center">
            <Inbox className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm font-bold">لسه مفيش معاملات</p>
            <p className="mt-1 text-xs text-muted-foreground">
              أول ما تعمل طلب أو تشحن رصيد هيظهر هنا
            </p>
          </div>
        )}

        {rows.map((r, idx) => {
          if (r.kind === "order") {
            const statusInfo = ORDER_STATUS[r.order.status] ?? FALLBACK_ORDER_STATUS;
            const storeName =
              r.order.storeId && typeof r.order.storeId === "object"
                ? (r.order.storeId as Store).name || "متجر"
                : "متجر";
            const itemsCount = Array.isArray(r.order.items) ? r.order.items.length : 0;
            return (
            <Link
              key={`o-${r.id || idx}`}
              to="/orders"
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition hover:bg-accent"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)]/10">
                <Receipt className="h-5 w-5 text-[var(--brand)]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-extrabold">
                    طلب من {storeName}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${statusInfo.tone}`}
                  >
                    {statusInfo.label}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {itemsCount} صنف · {fmtDate(r.order.createdAt)}
                </p>
                <p dir="ltr" className="mt-0.5 text-[10px] text-muted-foreground">
                  #{r.id.slice(-8)}
                </p>
              </div>
              <div className="text-end">
                <p className="text-sm font-black">{formatEGP(Number(r.order.total) || 0)}</p>
                <ChevronLeft className="ms-auto mt-1 h-4 w-4 text-muted-foreground" />
              </div>
            </Link>
            );
          }
          return (
            <Link
              key={`w-${r.id || idx}`}
              to="/transaction/$id"
              params={{ id: r.id }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition hover:bg-accent"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-accent)]/10">
                <Wallet className="h-5 w-5 text-[var(--brand-accent)]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-extrabold">{txTypeLabel(r.tx.type)}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      TX_TONE[r.tx.status] ?? "bg-muted text-muted-foreground"
                    }`}
                  >
                    {txStatusLabel(r.tx.status)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {fmtDate(r.tx.createdAt)}
                </p>
                {r.tx.reference && (
                  <p dir="ltr" className="mt-0.5 text-[10px] text-muted-foreground">
                    {r.tx.reference}
                  </p>
                )}
              </div>
              <div className="text-end">
                <p
                  className={`text-sm font-black ${
                    isCredit(r.tx.type) ? "text-emerald-600" : "text-foreground"
                  }`}
                >
                  {isCredit(r.tx.type) ? "+" : "-"}
                  {formatEGP(Math.abs(Number(r.tx.amount) || 0))}
                </p>
                <ChevronLeft className="ms-auto mt-1 h-4 w-4 text-muted-foreground" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
