import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useMe } from "@/lib/auth";
import { formatEGP } from "@/lib/format";
import {
  PLUS_PLANS,
  cancelPlus,
  daysLeft,
  fetchPlusStatus,
  formatArabicDate,
  subscribePlus,
  type PlusPlanId,
} from "@/lib/plus";
import {
  ArrowLeft,
  Bike,
  BadgePercent,
  Crown,
  Headphones,
  Loader2,
  Sparkles,
  Ticket,
  Check,
  ShieldCheck,
} from "lucide-react";

export const Route = createFileRoute("/_app/aho-plus")({
  head: () => ({
    meta: [
      { title: "AHO Plus — اشتراك التوصيل المجاني في الدقهلية" },
      {
        name: "description",
        content:
          "اشترك في AHO Plus واستمتع بتوصيل مجاني وخصومات حصرية على طلباتك من متاجر الدقهلية.",
      },
      { property: "og:title", content: "AHO Plus — مزايا واشتراك" },
      {
        property: "og:description",
        content: "توصيل مجاني، خصم 15%، وأولوية في الدعم مع AHO Plus.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlusPage,
});

const BENEFITS = [
  {
    icon: Bike,
    title: "توصيل مجاني بلا حدود",
    desc: "من كل المتاجر المشاركة في الدقهلية، من غير حد أدنى معقد",
  },
  {
    icon: BadgePercent,
    title: "خصم 15% على كل طلب",
    desc: "الخصم بيتحسب أوتوماتيك في صفحة الدفع",
  },
  {
    icon: Ticket,
    title: "كوبونات حصرية للمشتركين",
    desc: "عروض شهرية مش متاحة لغير المشتركين",
  },
  {
    icon: Headphones,
    title: "دعم بأولوية",
    desc: "طلبك بيتراجع الأول ودعمك بيرد عليك أسرع",
  },
];

function PlusPage() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<PlusPlanId>("yearly");

  const { data: status, isLoading } = useQuery({
    queryKey: ["plus-status"],
    queryFn: fetchPlusStatus,
    staleTime: 60_000,
  });

  const subscribe = useMutation({
    mutationFn: () => subscribePlus(selected),
    onSuccess: (s) => {
      qc.setQueryData(["plus-status"], s);
      toast.success("مبروك! اشتراكك في AHO Plus اتفعّل");
    },
    onError: () => toast.error("مقدرناش نفعّل الاشتراك، جرّب تاني"),
  });

  const cancel = useMutation({
    mutationFn: cancelPlus,
    onSuccess: (s) => {
      qc.setQueryData(["plus-status"], s);
      toast.success("تم إلغاء التجديد التلقائي");
    },
    onError: () => toast.error("مقدرناش نلغي الاشتراك دلوقتي"),
  });

  const active = !!status?.active;
  const remaining = daysLeft(status?.renewsAt);

  return (
    <div className="pb-24">
      {/* Hero */}
      <header className="bg-brand-gradient px-5 pb-8 pt-6 text-primary-foreground">
        <div className="flex items-center gap-3">
          <Link
            to="/profile"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-background/20"
            aria-label="رجوع"
          >
            <ArrowLeft className="h-5 w-5 rotate-180" />
          </Link>
          <h1 className="flex-1 text-lg font-extrabold">AHO Plus</h1>
          <Crown className="h-6 w-6" />
        </div>

        <div className="mt-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-background/20 text-3xl backdrop-blur-sm">
            👑
          </div>
          <h2 className="mt-3 text-2xl font-extrabold">
            {active ? "أنت مشترك في AHO Plus" : "توصيل بلا حدود"}
          </h2>
          <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-primary-foreground/85">
            {active
              ? `${me?.name ? me.name + "، " : ""}استمتع بتوصيل مجاني وخصم 15% على كل طلباتك`
              : "اشترك واستمتع بتوصيل مجاني وخصم 15% من متاجر الدقهلية"}
          </p>
        </div>

        {/* Status card */}
        <div className="mt-5 rounded-2xl bg-background/15 p-4 backdrop-blur-sm">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              جاري تحميل حالة الاشتراك...
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center">
              <StatBox
                label="الحالة"
                value={active ? "مُفعّل" : "غير مُفعّل"}
              />
              <StatBox
                label={active ? "التجديد بعد" : "التوفير المتوقع"}
                value={
                  active
                    ? remaining != null
                      ? `${remaining} يوم`
                      : "—"
                    : "150 ج.م/شهر"
                }
              />
              <StatBox
                label="وفّرت معانا"
                value={formatEGP(status?.savedPiasters || 0)}
              />
            </div>
          )}
        </div>
      </header>

      {/* Benefits */}
      <section className="px-5 pt-5">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
          <Sparkles className="h-4 w-4 text-[var(--brand-accent)]" />
          مزايا الاشتراك
        </h3>
        <div className="mt-3 space-y-2">
          {BENEFITS.map((b) => (
            <div
              key={b.title}
              className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)]/10 text-[var(--brand)]">
                <b.icon className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">{b.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {b.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Subscription details / plans */}
      <section className="px-5 pt-6">
        <h3 className="text-sm font-extrabold text-foreground">
          {active ? "تفاصيل اشتراكك" : "اختار خطة الاشتراك"}
        </h3>

        {active ? (
          <div className="mt-3 space-y-2 rounded-2xl border border-border bg-card p-4">
            <DetailRow
              label="الخطة"
              value={
                PLUS_PLANS.find((p) => p.id === status?.planId)?.nameAr ||
                "اشتراك AHO Plus"
              }
            />
            <DetailRow
              label="تاريخ البداية"
              value={formatArabicDate(status?.startedAt)}
            />
            <DetailRow
              label="التجديد القادم"
              value={formatArabicDate(status?.renewsAt)}
            />
            <DetailRow
              label="التجديد التلقائي"
              value={status?.autoRenew ? "مُفعّل" : "متوقف"}
            />
            <DetailRow
              label="توصيلات مجانية"
              value={`${status?.freeDeliveries || 0} توصيلة`}
            />

            <button
              onClick={() => cancel.mutate()}
              disabled={cancel.isPending}
              className="mt-3 h-11 w-full rounded-2xl border border-destructive/30 text-sm font-bold text-destructive disabled:opacity-50"
            >
              {cancel.isPending ? "جاري الإلغاء..." : "إلغاء الاشتراك"}
            </button>
          </div>
        ) : (
          <>
            <div className="mt-3 space-y-2">
              {PLUS_PLANS.map((p) => {
                const isSel = selected === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setSelected(p.id)}
                    className={`w-full rounded-2xl border p-4 text-right transition-all ${
                      isSel
                        ? "border-[var(--brand)] bg-[var(--brand)]/5 ring-2 ring-[var(--brand)]/30"
                        : "border-border bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSel
                            ? "border-[var(--brand)] bg-[var(--brand)] text-primary-foreground"
                            : "border-border"
                        }`}
                      >
                        {isSel && <Check className="h-3 w-3" />}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-foreground">
                            {p.nameAr}
                          </span>
                          {p.badgeAr && (
                            <span className="rounded-full bg-[var(--brand-accent)]/15 px-2 py-0.5 text-[10px] font-extrabold text-[var(--brand-accent)]">
                              {p.badgeAr}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {p.noteAr}
                        </p>
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-extrabold text-[var(--brand)]">
                          {formatEGP(p.price)}
                        </p>
                        {p.compareAt && (
                          <p className="text-[11px] text-muted-foreground line-through">
                            {formatEGP(p.compareAt)}
                          </p>
                        )}
                        <p className="text-[10px] text-muted-foreground">
                          {p.periodAr}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" />
              تقدر تلغي في أي وقت من نفس الصفحة
            </p>
          </>
        )}
      </section>

      {/* Sticky CTA */}
      {!active && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-card/95 p-4 backdrop-blur-sm">
          <button
            onClick={() => subscribe.mutate()}
            disabled={subscribe.isPending}
            className="mx-auto flex h-12 w-full max-w-md items-center justify-center gap-2 rounded-2xl bg-[var(--brand)] text-sm font-extrabold text-primary-foreground shadow-brand disabled:opacity-60"
          >
            {subscribe.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                جاري التفعيل...
              </>
            ) : (
              <>
                <Crown className="h-4 w-4" />
                اشترك الآن —{" "}
                {formatEGP(
                  PLUS_PLANS.find((p) => p.id === selected)?.price || 0,
                )}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-primary-foreground/80">{label}</p>
      <p className="mt-0.5 text-sm font-extrabold">{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-2 last:border-b-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-bold text-foreground">{value}</span>
    </div>
  );
}
