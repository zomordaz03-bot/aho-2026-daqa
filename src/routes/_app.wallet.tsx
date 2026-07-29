import { createFileRoute, Link } from "@tanstack/react-router";
import { useMe } from "@/lib/auth";
import { formatEGP } from "@/lib/format";
import {
  Wallet,
  ArrowLeft,
  Plus,
  History,
  Gift,
  CreditCard,
  ShieldCheck,
  CircleHelp,
} from "lucide-react";

export const Route = createFileRoute("/_app/wallet")({
  component: WalletPage,
});

const TRANSACTIONS = [
  { id: "t1", title: "استرداد نقدي — طلب #1024", amount: 12_500, date: "اليوم", type: "in" as const },
  { id: "t2", title: "دفع — طلب #1020", amount: 89_000, date: "أمس", type: "out" as const },
  { id: "t3", title: "إضافة رصيد", amount: 200_000, date: "15 يوليو", type: "in" as const },
  { id: "t4", title: "خصم كوبون AHO50", amount: 44_500, date: "10 يوليو", type: "out" as const },
];

function WalletPage() {
  const { data: me } = useMe();
  const balance = 124_750; // demo until backend exposes /customer/wallet

  return (
    <div className="mx-auto w-full max-w-6xl pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/85 backdrop-blur-xl">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 pt-4 pb-3">
          <Link
            to="/home"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-card border border-border shadow-sm"
            aria-label="رجوع"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-center text-lg font-black text-foreground">محفظة AHO</h1>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-card border border-border shadow-sm">
            <CircleHelp className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>
      </header>

      {/* Balance card */}
      <section className="px-4 mt-2">
        <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-6 text-white shadow-brand">
          <div className="relative z-10">
            <p className="text-sm font-medium text-white/85">الرصيد المتاح</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-4xl font-black tracking-tight">{formatEGP(balance)}</span>
              <span className="text-sm font-bold opacity-80">ج.م</span>
            </div>
            <p className="mt-2 text-xs font-medium text-white/80">
              {me?.name ? `مرحباً ${me.name}` : "مرحباً بك في محفظة AHO"}
            </p>
          </div>
          <div className="absolute -bottom-6 -start-6 h-32 w-32 rounded-full bg-white/10" />
          <div className="absolute -top-8 -end-8 h-40 w-40 rounded-full bg-white/10" />
        </div>
      </section>

      {/* Quick actions */}
      <section className="px-4 mt-4">
        <div className="grid grid-cols-3 gap-3">
          <ActionButton icon={Plus} label="إضافة رصيد" />
          <ActionButton icon={History} label="الحركات" />
          <ActionButton icon={Gift} label="المكافآت" />
        </div>
      </section>

      {/* Payment methods */}
      <section className="px-4 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-black text-foreground">طرق الدفع</h2>
          <button className="text-xs font-bold text-[var(--brand)]">إدارة</button>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)]/10">
              <CreditCard className="h-5 w-5 text-[var(--brand)]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground">محفظة AHO</p>
              <p className="text-xs text-muted-foreground">الطريقة المفضلة للدفع السريع</p>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-[var(--brand-accent)]">
              <ShieldCheck className="h-4 w-4" /> افتراضي
            </div>
          </div>
        </div>
      </section>

      {/* Transactions */}
      <section className="px-4 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-black text-foreground">آخر الحركات</h2>
          <button className="text-xs font-bold text-muted-foreground">عرض الكل</button>
        </div>
        <div className="space-y-2">
          {TRANSACTIONS.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    tx.type === "in"
                      ? "bg-emerald-500/10 text-emerald-600"
                      : "bg-rose-500/10 text-rose-600"
                  }`}
                >
                  <Wallet className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{tx.title}</p>
                  <p className="text-xs text-muted-foreground">{tx.date}</p>
                </div>
              </div>
              <span
                className={`text-sm font-black shrink-0 ${
                  tx.type === "in" ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {tx.type === "in" ? "+" : "-"} {formatEGP(tx.amount)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Backend note */}
      <div className="mx-4 mt-6 rounded-2xl border border-dashed border-border bg-card/50 p-4 text-center">
        <p className="text-xs text-muted-foreground leading-relaxed">
          المحفظة تعمل بشكل تجريبي. ربط الرصيد والمعاملات الحقيقية يتم من الباك إند عند توفير endpoint <code>/customer/wallet</code>.
        </p>
      </div>
    </div>
  );
}

function ActionButton({ icon: Icon, label }: { icon: typeof Plus; label: string }) {
  return (
    <button className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-3 shadow-sm transition hover:bg-accent">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)]/10">
        <Icon className="h-5 w-5 text-[var(--brand)]" />
      </div>
      <span className="text-xs font-bold text-foreground">{label}</span>
    </button>
  );
}
