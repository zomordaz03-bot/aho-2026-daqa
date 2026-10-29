import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/PageHeader";
import { EasyKashSheet } from "@/components/EasyKashSheet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatEGP } from "@/lib/format";
import { TERMS_URL } from "@/lib/legal";
import {
  PLUS_QUERY_KEY,
  formatPlusDate,
  isPlusActive,
  plusApi,
  plusStatusLabel,
  type PlusCycle,
  type PlusPlan,
} from "@/lib/plus";
import {
  BadgePercent,
  Bike,
  CheckCircle2,
  Crown,
  Gift,
  Headphones,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";

export const Route = createFileRoute("/_app/aho-plus")({
  head: () => ({
    meta: [
      { title: "AHO Plus — توصيل مجاني وخصومات حصرية" },
      {
        name: "description",
        content:
          "اشترك في AHO Plus واستمتع بتوصيل مجاني، خصومات حصرية، كاش باك على المحفظة ودعم أولوية لك ولعائلتك.",
      },
      { property: "og:title", content: "AHO Plus — كل مزايا AHO للعائلة كلها" },
      {
        property: "og:description",
        content: "توصيل مجاني وخصومات حصرية وكاش باك مع باقة فردية أو عائلية لحد 4 أفراد.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AhoPlusPage,
});

const TRIAL_DAYS = 7;

/** الأسعار بالجنيه — تتحول لقروش عند الدفع. */
const PRICES: Record<PlusPlan, Record<PlusCycle, { intro: number; then: number; unit: string }>> = {
  family: {
    monthly: { intro: 110, then: 159, unit: "شهريًا" },
    yearly: { intro: 990, then: 1490, unit: "سنويًا" },
  },
  single: {
    monthly: { intro: 69, then: 99, unit: "شهريًا" },
    yearly: { intro: 590, then: 890, unit: "سنويًا" },
  },
};

const BENEFITS: Record<PlusPlan, { icon: typeof Bike; title: string; body: string }[]> = {
  family: [
    {
      icon: Bike,
      title: "توصيل مجاني للعائلة كلها",
      body: "الحد الأدنى للطلبات يبدأ من 150 ج.م للمطاعم و180 ج.م لباقي المحلات.",
    },
    {
      icon: Users,
      title: "شارك المزايا مع 3 أفراد",
      body: "ضيف لحد 3 أفراد من عيلتك على اشتراكك مجانًا وكل واحد له حسابه.",
    },
    {
      icon: Wallet,
      title: "حدد مصروف لكل فرد",
      body: "تحكّم في الإنفاق وحدد حد شهري مخصص لكل فرد في العائلة.",
    },
    {
      icon: BadgePercent,
      title: "خصومات حصرية",
      body: "عروض مخصصة لأعضاء Plus من متاجر كل مصر على مدار الشهر.",
    },
    {
      icon: Headphones,
      title: "دعم أولوية",
      body: "خدمة عملاء أسرع وأولوية في حل مشاكل الطلبات.",
    },
  ],
  single: [
    {
      icon: Bike,
      title: "توصيل مجاني غير محدود",
      body: "من كل المتاجر المشتركة، بحد أدنى 150 ج.م للمطاعم.",
    },
    {
      icon: BadgePercent,
      title: "خصومات حصرية",
      body: "كوبونات شهرية لأعضاء AHO Plus فقط.",
    },
    {
      icon: Gift,
      title: "كاش باك على المحفظة",
      body: "استرجاع جزء من قيمة كل طلب في AHO Pay.",
    },
    { icon: Headphones, title: "دعم أولوية", body: "دعم أسرع لطلباتك في أي وقت." },
  ],
};

function AhoPlusPage() {
  const qc = useQueryClient();
  const [kind, setKind] = useState<PlusPlan>("family");
  const [sheet, setSheet] = useState(false);
  const [cycle, setCycle] = useState<PlusCycle>("monthly");
  const [selected, setSelected] = useState<PlusPlan>("family");
  const [gateway, setGateway] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState<false | "auto" | "full">(false);

  const sub = useQuery({
    queryKey: PLUS_QUERY_KEY,
    queryFn: async () => {
      try {
        return await plusApi.get();
      } catch {
        return null;
      }
    },
    staleTime: 15_000,
  });
  const current = sub.data ?? null;
  const active = isPlusActive(current);

  const price = PRICES[selected][cycle];

  const subscribe = useMutation({
    mutationFn: (payload: { reference: string; method: string }) =>
      plusApi.subscribe({
        plan: selected,
        cycle,
        pricePiasters: price.intro * 100,
        renewalPricePiasters: price.then * 100,
        trialDays: TRIAL_DAYS,
        reference: payload.reference,
        method: payload.method,
      }),
    onSuccess: (data) => {
      qc.setQueryData(PLUS_QUERY_KEY, data);
      qc.invalidateQueries({ queryKey: PLUS_QUERY_KEY });
      setConfirmation(true);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const autoRenew = useMutation({
    mutationFn: (value: boolean) => plusApi.setAutoRenew(value),
    onSuccess: (data, value) => {
      qc.setQueryData(PLUS_QUERY_KEY, data);
      toast.success(value ? "تم تفعيل التجديد التلقائي" : "تم إيقاف التجديد التلقائي");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancel = useMutation({
    mutationFn: () => plusApi.cancel(),
    onSuccess: (data) => {
      qc.setQueryData(PLUS_QUERY_KEY, data);
      toast.success("تم إلغاء اشتراك AHO Plus");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="pb-32">
      <PageHeader title="AHO Plus" subtitle="All Home Orders · اشتراك" />

      {/* Active subscription management */}
      {active && (
        <section className="mb-4 px-5">
          <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-primary" />
                <h2 className="text-base font-black">اشتراكك الحالي</h2>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-black text-primary">
                {plusStatusLabel(current)}
              </span>
            </div>

            <dl className="mt-4 space-y-2 text-xs font-semibold">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">الباقة</dt>
                <dd className="font-extrabold">
                  {current?.plan === "family" ? "العائلية (4 أفراد)" : "الفردية"} ·{" "}
                  {current?.cycle === "yearly" ? "سنوي" : "شهري"}
                </dd>
              </div>
              {current?.trialEndsAt && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">تنتهي التجربة المجانية</dt>
                  <dd className="font-extrabold">{formatPlusDate(current.trialEndsAt)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted-foreground">
                  {current?.autoRenew ? "التجديد القادم" : "ينتهي الاشتراك في"}
                </dt>
                <dd className="font-extrabold">{formatPlusDate(current?.currentPeriodEnd)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">قيمة التجديد</dt>
                <dd className="font-extrabold">
                  {formatEGP(current?.renewalPricePiasters ?? 0)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-muted px-4 py-3">
              <div>
                <p className="text-xs font-extrabold">التجديد التلقائي</p>
                <p className="text-[11px] font-semibold text-muted-foreground">
                  {current?.autoRenew
                    ? "هيتجدد تلقائيًا في نهاية المدة"
                    : "لن يتم التجديد — المزايا تفضل شغالة لحد نهاية المدة"}
                </p>
              </div>
              <button
                type="button"
                disabled={autoRenew.isPending}
                onClick={() =>
                  current?.autoRenew ? setConfirmCancel("auto") : autoRenew.mutate(true)
                }
                className={cn(
                  "rounded-full px-4 py-2 text-xs font-black",
                  current?.autoRenew
                    ? "bg-background text-foreground"
                    : "bg-foreground text-background",
                )}
              >
                {current?.autoRenew ? "إيقاف" : "تفعيل"}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setConfirmCancel("full")}
              className="mt-3 w-full rounded-2xl border border-destructive/40 py-3 text-xs font-black text-destructive"
            >
              إلغاء الاشتراك نهائيًا
            </button>
          </div>
        </section>
      )}

      {/* Plan switcher */}
      <div className="px-5">
        <div className="grid grid-cols-2 gap-2 rounded-full bg-muted p-1">
          {(["family", "single"] as PlusPlan[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={cn(
                "relative rounded-full py-2.5 text-sm font-extrabold transition-colors",
                kind === k ? "bg-foreground text-background" : "text-muted-foreground",
              )}
            >
              {k === "family" ? "الباقة العائلية" : "الباقة الفردية"}
              {k === "family" && (
                <span className="absolute -top-2 start-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-black text-accent-foreground">
                  جديد
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Hero */}
      <section className="mt-4 px-5">
        <div className="overflow-hidden rounded-3xl bg-brand-gradient p-6 text-primary-foreground shadow-brand">
          <div className="flex items-center gap-2 text-xs font-black">
            <Crown className="h-4 w-4" />
            AHO Plus
          </div>
          <h2 className="mt-3 text-3xl font-black leading-tight">
            {kind === "family" ? (
              <>
                كل مزايا AHO
                <br />
                <span className="text-accent">للعائلة كلها</span>
              </>
            ) : (
              <>
                وفّر في كل طلب
                <br />
                <span className="text-accent">توصيل مجاني</span>
              </>
            )}
          </h2>
          <p className="mt-3 text-sm font-semibold text-primary-foreground/85">
            {kind === "family"
              ? "شارك المزايا مع 3 أفراد من عائلتك مجانًا، وحدد مصروف كل فرد."
              : "توصيل مجاني وخصومات حصرية وكاش باك على محفظة AHO Pay."}
          </p>
          <div className="mt-5 flex items-center gap-2 rounded-2xl bg-background/15 px-4 py-3 text-sm font-extrabold backdrop-blur-sm">
            <Sparkles className="h-4 w-4" />7 أيام مجانًا + خصم 30% لمدة شهر
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="mt-5 space-y-3 px-5">
        {BENEFITS[kind].map((b) => (
          <article
            key={b.title}
            className="flex gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <b.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold">{b.title}</h3>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-muted-foreground">
                {b.body}
              </p>
            </div>
          </article>
        ))}
      </section>

      <p className="mt-4 px-5 text-center text-[11px] font-semibold text-muted-foreground">
        7 أيام تجربة مجانية · يمكنك الإلغاء في أي وقت ·{" "}
        <a
          href={TERMS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-[var(--brand)]"
        >
          تطبق الشروط والأحكام
        </a>
      </p>

      {/* Sticky CTA */}
      {!active && (
        <div className="fixed inset-x-0 bottom-16 z-30 mx-auto max-w-md px-5">
          <button
            type="button"
            onClick={() => {
              setSelected(kind);
              setSheet(true);
            }}
            className="w-full rounded-2xl bg-accent py-4 text-base font-black text-accent-foreground shadow-brand"
          >
            اختر الاشتراك الأنسب لك
          </button>
        </div>
      )}

      <Drawer open={sheet} onOpenChange={setSheet}>
        <DrawerContent className="mx-auto max-w-md">
          <DrawerHeader className="text-start">
            <DrawerTitle className="text-xl font-black">اختر باقة</DrawerTitle>
            <p className="text-xs font-semibold text-muted-foreground">
              تتجدد تلقائيًا. يمكنك الإلغاء في أي وقت.
            </p>
          </DrawerHeader>

          <div className="space-y-3 px-5 pb-3">
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground">
              <Gift className="h-4 w-4" />7 أيام مجانًا + خصم 30% لمدة شهر
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-full bg-muted p-1">
              {(["monthly", "yearly"] as PlusCycle[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCycle(c)}
                  className={cn(
                    "rounded-full py-2 text-sm font-extrabold transition-colors",
                    cycle === c ? "bg-foreground text-background" : "text-muted-foreground",
                  )}
                >
                  {c === "monthly" ? "شهريًا" : "سنويًا"}
                </button>
              ))}
            </div>

            {(["family", "single"] as PlusPlan[]).map((k) => {
              const p = PRICES[k][cycle];
              const isSelected = selected === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelected(k)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-start transition-colors",
                    isSelected ? "border-foreground bg-card" : "border-border bg-card",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                      isSelected ? "border-foreground" : "border-muted-foreground/40",
                    )}
                  >
                    {isSelected && <span className="h-2.5 w-2.5 rounded-full bg-foreground" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-black">
                        {k === "family" ? "الباقة العائلية" : "الباقة الفردية"}
                      </span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-extrabold text-muted-foreground">
                        {k === "family" ? "4 أفراد" : "فرد 1"}
                      </span>
                    </span>
                    <span className="mt-1 block text-xs font-extrabold">
                      {p.intro} ج.م {p.unit} لمدة {cycle === "monthly" ? "شهر" : "سنة"}
                    </span>
                    <span className="block text-[11px] font-semibold text-muted-foreground">
                      ثم {p.then} ج.م {p.unit}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-border px-5 pb-6 pt-3">
            <p className="mb-3 text-center text-[11px] font-semibold text-muted-foreground">
              مجانًا لمدة {TRIAL_DAYS} أيام، وبعدها {price.intro} ج.م {price.unit} ثم {price.then}{" "}
              ج.م {price.unit}
            </p>
            <button
              type="button"
              disabled={subscribe.isPending}
              onClick={() => {
                setSheet(false);
                setGateway(true);
              }}
              className="w-full rounded-2xl bg-accent py-4 text-base font-black text-accent-foreground shadow-brand disabled:opacity-60"
            >
              ابدأ التجربة المجانية
            </button>
            <a
              href={TERMS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 block text-center text-[11px] font-bold underline"
            >
              تطبق الشروط والأحكام
            </a>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Payment */}
      {gateway && (
        <EasyKashSheet
          amount={price.intro * 100}
          purpose="plus_subscription"
          metadata={{
            plan: selected,
            cycle,
            pricePiasters: price.intro * 100,
            renewalPricePiasters: price.then * 100,
            trialDays: TRIAL_DAYS,
          }}
          title="تفعيل AHO Plus"
          onClose={() => setGateway(false)}
        />
      )}

      {/* Confirmation */}
      {confirmation && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center">
          <div className="w-full max-w-md rounded-t-3xl bg-background p-6 text-center sm:rounded-3xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="h-9 w-9 text-primary" />
            </div>
            <h3 className="mt-4 text-xl font-black">تم تفعيل AHO Plus 🎉</h3>
            <p className="mt-2 text-sm font-semibold text-muted-foreground">
              تجربتك المجانية شغالة لحد {formatPlusDate(current?.trialEndsAt)}. بعدها هيتم خصم{" "}
              {formatEGP(current?.pricePiasters ?? price.intro * 100)}.
            </p>
            <div className="mt-4 space-y-2 rounded-2xl bg-muted p-4 text-start text-xs font-semibold">
              <div className="flex justify-between">
                <span className="text-muted-foreground">الباقة</span>
                <span className="font-extrabold">
                  {selected === "family" ? "العائلية · 4 أفراد" : "الفردية"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">الدورة</span>
                <span className="font-extrabold">{cycle === "yearly" ? "سنوي" : "شهري"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">التجديد القادم</span>
                <span className="font-extrabold">
                  {formatPlusDate(current?.currentPeriodEnd)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmation(false)}
              className="mt-5 w-full rounded-2xl bg-accent py-4 text-base font-black text-accent-foreground"
            >
              تمام، يلا نطلب
            </button>
          </div>
        </div>
      )}

      <AlertDialog open={confirmCancel !== false} onOpenChange={() => setConfirmCancel(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmCancel === "full" ? "إلغاء اشتراك AHO Plus؟" : "إيقاف التجديد التلقائي؟"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmCancel === "full"
                ? "هتفقد مزايا Plus فورًا: التوصيل المجاني والخصومات الحصرية."
                : `المزايا هتفضل شغالة لحد ${formatPlusDate(current?.currentPeriodEnd)} وبعدها الاشتراك هيقف من غير تجديد.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>رجوع</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmCancel === "full") cancel.mutate();
                else autoRenew.mutate(false);
                setConfirmCancel(false);
              }}
            >
              تأكيد
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
