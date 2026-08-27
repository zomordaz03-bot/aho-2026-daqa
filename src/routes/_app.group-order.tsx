import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { groupOrders } from "@/lib/group-order";
import { PageHeader } from "@/components/PageHeader";
import type { Store } from "@/lib/types";
import { Link2, Smartphone, CreditCard, Users, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_app/group-order")({
  head: () => ({
    meta: [
      { title: "الطلب الجماعي — AHO" },
      {
        name: "description",
        content:
          "ابدأ طلبًا جماعيًا مع أصدقائك أو زملاء العمل: شارك الرابط، كل واحد يضيف طلبه، وتدفع أنت للمجموعة.",
      },
      { property: "og:title", content: "الطلب الجماعي — AHO" },
      {
        property: "og:description",
        content: "طلب واحد من AHO يجمع طلبات كل الأصدقاء، والدفع مرة واحدة.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GroupOrderIntro,
});

const BULLETS = [
  { icon: Link2, text: "شارك رابط الطلب الجماعي مع أصدقائك للانضمام" },
  { icon: Smartphone, text: "يضيف كل شخص طلبه من هاتفه الخاص" },
  { icon: CreditCard, text: "تدفع أنت للمجموعة" },
];

function GroupOrderIntro() {
  const nav = useNavigate();
  const cart = useCart();
  const { data: me } = useMe();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"start" | "join" | null>(null);

  const storeQ = useQuery({
    queryKey: ["store-group", cart.storeId],
    queryFn: () => api<{ store: Store }>(`/customer/stores/${cart.storeId}`),
    enabled: !!cart.storeId,
  });
  const store = storeQ.data?.store;

  const start = async () => {
    if (!cart.storeId) {
      toast.error("اختار المتجر الأول", { description: "افتح متجر وابدأ منه طلبك الجماعي" });
      void nav({ to: "/restaurants" });
      return;
    }
    setBusy("start");
    try {
      const group = await groupOrders.create({
        storeId: cart.storeId,
        storeName: store?.name,
        hostName: me?.name ?? undefined,
      });
      void nav({ to: "/group/$id", params: { id: group._id } });
    } catch {
      toast.error("تعذّر بدء الطلب الجماعي، حاول تاني");
    } finally {
      setBusy(null);
    }
  };

  const join = async () => {
    if (!code.trim()) return;
    setBusy("join");
    try {
      const group = await groupOrders.join(code);
      void nav({ to: "/group/$id", params: { id: group._id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "تعذّر الانضمام للطلب");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="pb-28">
      <PageHeader title="الطلب الجماعي" subtitle="اطلبوا مع بعض وادفع مرة واحدة" backTo="/home" />

      <div className="px-5">
        <div className="rounded-3xl border border-border bg-card p-6 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Users className="h-9 w-9 text-primary" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold">الطلب الجماعي أصبح أسهل</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            ابدأ طلبًا مشتركًا مع أصدقائك، زملاء العمل، أو عائلتك.
          </p>

          <ul className="mt-6 space-y-4 text-right">
            {BULLETS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/15">
                  <Icon className="h-5 w-5 text-accent-foreground" />
                </span>
                <span className="pt-2 text-sm font-semibold leading-snug">{text}</span>
              </li>
            ))}
          </ul>

          {store && (
            <p className="mt-6 rounded-2xl bg-muted px-4 py-3 text-xs font-bold text-muted-foreground">
              هيبدأ الطلب من: {store.name}
            </p>
          )}

          <button
            type="button"
            onClick={start}
            disabled={busy !== null}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-base font-extrabold text-primary-foreground disabled:opacity-60"
          >
            {busy === "start" && <Loader2 className="h-4 w-4 animate-spin" />}
            ابدأ طلبك الجماعي
          </button>
        </div>

        <div className="mt-4 rounded-3xl border border-border bg-card p-5">
          <h3 className="text-sm font-extrabold">عندك كود دعوة؟</h3>
          <div className="mt-3 flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="مثال: AH7K2P"
              className="h-12 flex-1 rounded-2xl border border-border bg-background px-4 text-center text-sm font-extrabold tracking-[0.3em]"
            />
            <button
              type="button"
              onClick={join}
              disabled={!code.trim() || busy !== null}
              className="h-12 rounded-2xl bg-secondary px-5 text-sm font-extrabold text-secondary-foreground disabled:opacity-50"
            >
              انضم
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
