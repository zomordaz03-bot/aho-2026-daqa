import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ArrowLeft, Gift, Star, Trophy, Zap } from "lucide-react";

export const Route = createFileRoute("/_app/rewards")({
  head: () => ({
    meta: [
      { title: "مكافآت AHO — اجمع نقاطك واستبدلها" },
      {
        name: "description",
        content:
          "اجمع نقاط مع كل طلب من متاجر الدقهلية واستبدلها بخصومات وتوصيل مجاني من AHO.",
      },
      { property: "og:title", content: "مكافآت AHO" },
      {
        property: "og:description",
        content: "نقاط على كل طلب، واستبدال فوري بخصومات وتوصيل مجاني.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RewardsPage,
});

type RewardsData = { points: number; tier?: string };

const TIERS = [
  { name: "برونزي", min: 0, icon: Star },
  { name: "فضي", min: 500, icon: Zap },
  { name: "ذهبي", min: 1500, icon: Trophy },
];

const REDEEM = [
  { points: 200, label: "خصم 20 ج.م على أي طلب" },
  { points: 400, label: "توصيل مجاني لـ 3 طلبات" },
  { points: 800, label: "خصم 15% على طلبك الجاي" },
];

function RewardsPage() {
  const q = useQuery({
    queryKey: ["rewards"],
    queryFn: async () => {
      try {
        return await api<RewardsData>("/customer/rewards");
      } catch {
        return { points: 0 } as RewardsData;
      }
    },
  });

  const points = q.data?.points ?? 0;
  const tier = [...TIERS].reverse().find((t) => points >= t.min) ?? TIERS[0];
  const next = TIERS.find((t) => t.min > points);
  const progress = next
    ? Math.min(100, Math.round((points / next.min) * 100))
    : 100;

  return (
    <div className="pb-6">
      <PageHeader title="مكافآت AHO" />

      <div className="px-5">
        <div className="overflow-hidden rounded-3xl bg-brand-gradient p-5 text-primary-foreground shadow-brand">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-background/20 backdrop-blur-sm">
              <Gift className="h-7 w-7" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-primary-foreground/85">
                رصيد نقاطك
              </p>
              <p className="text-3xl font-black">
                {q.isLoading ? "…" : points.toLocaleString("ar-EG")}
              </p>
            </div>
            <span className="rounded-full bg-background/20 px-3 py-1 text-xs font-extrabold backdrop-blur-sm">
              {tier.name}
            </span>
          </div>

          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-background/25">
              <div
                className="h-full rounded-full bg-background/90 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] font-semibold text-primary-foreground/85">
              {next
                ? `فاضلك ${(next.min - points).toLocaleString("ar-EG")} نقطة توصل لمستوى ${next.name}`
                : "وصلت لأعلى مستوى 🎉"}
            </p>
          </div>
        </div>

        <h2 className="mt-6 mb-2 text-sm font-extrabold">استبدل نقاطك</h2>
        <div className="space-y-2">
          {REDEEM.map((r) => (
            <div
              key={r.points}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)]/10 text-sm font-black text-[var(--brand)]">
                {r.points}
              </div>
              <span className="flex-1 text-sm font-semibold">{r.label}</span>
              <button
                disabled={points < r.points}
                className="rounded-xl bg-[var(--brand)] px-3 py-2 text-xs font-black text-primary-foreground disabled:opacity-40"
              >
                استبدال
              </button>
            </div>
          ))}
        </div>

        <h2 className="mt-6 mb-2 text-sm font-extrabold">إزاي تجمع نقاط؟</h2>
        <ul className="space-y-2 rounded-2xl border border-border bg-card p-4 text-sm font-semibold text-muted-foreground">
          <li>• نقطة على كل 1 ج.م من قيمة طلبك</li>
          <li>• 50 نقطة هدية على أول طلب من أي متجر جديد</li>
          <li>• 100 نقطة لما تدعو صاحبك يطلب من AHO</li>
        </ul>

        <Link
          to="/orders"
          className="mt-5 flex h-12 items-center justify-center rounded-2xl bg-muted text-sm font-black text-foreground"
        >
          شوف طلباتك السابقة
        </Link>
      </div>
    </div>
  );
}

export function PageHeader({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-20 mb-4 flex items-center gap-3 border-b border-border bg-card/95 px-5 py-4 backdrop-blur">
      <Link
        to="/profile"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-muted"
        aria-label="رجوع"
      >
        <ArrowLeft className="h-4 w-4 rotate-180" />
      </Link>
      <h1 className="text-lg font-extrabold">{title}</h1>
    </header>
  );
}
