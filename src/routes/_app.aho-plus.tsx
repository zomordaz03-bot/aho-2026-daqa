import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { PageHeader } from "@/components/PageHeader";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  BadgePercent,
  Bike,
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

type PlanKind = "family" | "single";
type Cycle = "monthly" | "yearly";

const PRICES: Record<PlanKind, Record<Cycle, { intro: number; then: number; unit: string }>> = {
  family: {
    monthly: { intro: 110, then: 159, unit: "شهريًا" },
    yearly: { intro: 990, then: 1490, unit: "سنويًا" },
  },
  single: {
    monthly: { intro: 69, then: 99, unit: "شهريًا" },
    yearly: { intro: 590, then: 890, unit: "سنويًا" },
  },
};

const BENEFITS: Record<PlanKind, { icon: typeof Bike; title: string; body: string }[]> = {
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
      body: "عروض مخصصة لأعضاء Plus من متاجر الدقهلية على مدار الشهر.",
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
    {
      icon: Headphones,
      title: "دعم أولوية",
      body: "دعم أسرع لطلباتك في أي وقت.",
    },
  ],
};

function AhoPlusPage() {
  const [kind, setKind] = useState<PlanKind>("family");
  const [sheet, setSheet] = useState(false);
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const [selected, setSelected] = useState<PlanKind>("family");

  const price = PRICES[selected][cycle];

  return (
    <div className="pb-32">
      <PageHeader title="AHO Plus" subtitle="All Home Order · اشتراك" />

      {/* Plan switcher */}
      <div className="px-5">
        <div className="grid grid-cols-2 gap-2 rounded-full bg-muted p-1">
          {(["family", "single"] as PlanKind[]).map((k) => (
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
        7 أيام تجربة مجانية · يمكنك الإلغاء في أي وقت · تطبق الشروط والأحكام
      </p>

      {/* Sticky CTA */}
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
              {(["monthly", "yearly"] as Cycle[]).map((c) => (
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

            {(["family", "single"] as PlanKind[]).map((k) => {
              const p = PRICES[k][cycle];
              const active = selected === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelected(k)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-start transition-colors",
                    active ? "border-foreground bg-card" : "border-border bg-card",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                      active ? "border-foreground" : "border-muted-foreground/40",
                    )}
                  >
                    {active && <span className="h-2.5 w-2.5 rounded-full bg-foreground" />}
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
              سيُجدد الاشتراك تلقائيًا بسعر {price.then} ج.م {price.unit}
            </p>
            <button
              type="button"
              onClick={() => {
                setSheet(false);
                toast.success("هنفعّل تجربتك المجانية أول ما الدفع يتفعل", {
                  description:
                    selected === "family" ? "الباقة العائلية · 4 أفراد" : "الباقة الفردية",
                });
              }}
              className="w-full rounded-2xl bg-accent py-4 text-base font-black text-accent-foreground shadow-brand"
            >
              ابدأ التجربة المجانية
            </button>
            <p className="mt-3 text-center text-[11px] font-bold underline">
              تطبق الشروط والأحكام
            </p>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
