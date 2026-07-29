import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { formatEGP } from "@/lib/format";
import {
  fetchWalletTransaction,
  isCredit,
  txStatusLabel,
  txTypeLabel,
} from "@/lib/wallet";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  XCircle,
  Copy,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/transaction/$id")({
  head: () => ({
    meta: [
      { title: "تفاصيل معاملة AHO Pay" },
      {
        name: "description",
        content:
          "تفاصيل معاملة محفظة AHO Pay: المبلغ، النوع، الحالة، والرقم المرجعي.",
      },
      { property: "og:title", content: "تفاصيل معاملة AHO Pay" },
      {
        property: "og:description",
        content: "اعرف تفاصيل أي عملية دفع أو شحن رصيد في محفظة AHO Pay.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TxDetailsPage,
});

function TxDetailsPage() {
  const { id } = useParams({ from: "/_app/transaction/$id" });
  const q = useQuery({
    queryKey: ["wallet-tx", id],
    queryFn: () => fetchWalletTransaction(id),
  });

  const tx = q.data;
  const StatusIcon =
    tx?.status === "completed" ? CheckCircle2 : tx?.status === "pending" ? Clock : XCircle;
  const statusColor =
    tx?.status === "completed"
      ? "text-emerald-600"
      : tx?.status === "pending"
        ? "text-amber-600"
        : "text-destructive";

  const copyRef = async (v: string) => {
    try {
      await navigator.clipboard.writeText(v);
    } catch {
      /* ignore */
    }
    toast.success("تم نسخ الرقم المرجعي");
  };

  return (
    <div className="mx-auto w-full max-w-2xl pb-10">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-card/95 px-5 py-4 backdrop-blur">
        <Link
          to="/wallet"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-muted"
          aria-label="رجوع"
        >
          <ArrowLeft className="h-4 w-4 rotate-180" />
        </Link>
        <h1 className="text-lg font-extrabold">تفاصيل المعاملة</h1>
      </header>

      <div className="px-5 pt-5">
        {q.isLoading && <div className="h-40 animate-pulse rounded-3xl bg-muted" />}

        {!q.isLoading && !tx && (
          <div className="rounded-3xl border border-dashed border-border p-8 text-center">
            <Receipt className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-bold">المعاملة دي مش موجودة</p>
            <Link
              to="/wallet"
              className="mt-4 inline-flex h-11 items-center rounded-2xl bg-[var(--brand)] px-5 text-sm font-black text-primary-foreground"
            >
              ارجع للمحفظة
            </Link>
          </div>
        )}

        {tx && (
          <>
            <div className="rounded-3xl border border-border bg-card p-6 text-center">
              <StatusIcon className={`mx-auto h-10 w-10 ${statusColor}`} />
              <p
                className={`mt-3 text-3xl font-black ${isCredit(tx.type) ? "text-emerald-600" : "text-foreground"}`}
              >
                {isCredit(tx.type) ? "+" : "-"}
                {formatEGP(tx.amount)}
              </p>
              <p className="mt-1 text-sm font-bold text-muted-foreground">{tx.title}</p>
              <span
                className={`mt-3 inline-block rounded-full bg-muted px-3 py-1 text-xs font-extrabold ${statusColor}`}
              >
                {txStatusLabel(tx.status)}
              </span>
            </div>

            <div className="mt-4 divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
              <Row label="نوع المعاملة" value={txTypeLabel(tx.type)} />
              <Row label="المبلغ" value={formatEGP(tx.amount)} />
              <Row label="الحالة" value={txStatusLabel(tx.status)} />
              <Row
                label="التاريخ والوقت"
                value={new Date(tx.createdAt).toLocaleString("ar-EG", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              />
              <div className="flex items-center gap-2 px-4 py-3.5">
                <span className="flex-1 text-xs font-bold text-muted-foreground">
                  الرقم المرجعي
                </span>
                <span className="text-xs font-black">{tx.reference || tx.id}</span>
                <button
                  onClick={() => copyRef(tx.reference || tx.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-[var(--brand)]"
                  aria-label="نسخ"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <Link
              to="/help"
              className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-muted text-sm font-black"
            >
              في مشكلة في المعاملة دي؟ كلّم الدعم
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-3.5">
      <span className="flex-1 text-xs font-bold text-muted-foreground">{label}</span>
      <span className="text-sm font-extrabold">{value}</span>
    </div>
  );
}
