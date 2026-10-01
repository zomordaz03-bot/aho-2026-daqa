import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  groupOrders,
  groupTotals,
  participantSubtotal,
  shareUrlFor,
  useLocalGroups,
  type GroupItem,
} from "@/lib/group-order";
import { cartActions, useCart } from "@/lib/cart";
import { formatEGP } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { Copy, Crown, Minus, Plus, Share2, ShoppingBag, Users, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_app/group/$id")({
  head: () => ({
    meta: [
      { title: "سلة الطلب الجماعي — AHO" },
      {
        name: "description",
        content: "تابع أصناف كل المشاركين في الطلب الجماعي، شارك الرابط وأتمّ الطلب دفعة واحدة.",
      },
      { property: "og:title", content: "سلة الطلب الجماعي — AHO" },
      {
        property: "og:description",
        content: "طلب جماعي واحد من AHO: كل واحد يضيف أصنافه، والدفع مرة واحدة.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GroupBasket,
  errorComponent: () => <GroupError />,
  notFoundComponent: () => <GroupError />,
});

function GroupError() {
  return (
    <div className="pb-28">
      <PageHeader title="الطلب الجماعي" backTo="/home" />
      <div className="px-5 text-center">
        <p className="mt-16 text-sm font-bold text-muted-foreground">
          حصلت مشكلة في فتح الطلب الجماعي. جرّب تاني.
        </p>
        <Link
          to="/group-order"
          className="mt-4 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-extrabold text-primary-foreground"
        >
          ابدأ طلب جديد
        </Link>
      </div>
    </div>
  );
}

function GroupBasket() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const local = useLocalGroups();
  const cart = useCart();
  const [busy, setBusy] = useState(false);

  const q = useQuery({
    queryKey: ["group-order", id, Object.keys(local).length, JSON.stringify(local[id] ?? null)],
    queryFn: () => groupOrders.get(id),
    refetchInterval: 15000,
  });

  const group = q.data;

  if (q.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="pb-28">
        <PageHeader title="الطلب الجماعي" backTo="/home" />
        <div className="px-5 text-center">
          <p className="mt-16 text-sm font-bold text-muted-foreground">
            الطلب الجماعي ده مش موجود أو انتهى.
          </p>
          <Link
            to="/group-order"
            className="mt-4 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-extrabold text-primary-foreground"
          >
            ابدأ طلب جديد
          </Link>
        </div>
      </div>
    );
  }

  const me = group.participants.find((p) => p.isMe) ??
    group.participants[0] ?? { id: "me", name: "أنت", isMe: true, items: [] };
  const totals = groupTotals(group);
  const link = shareUrlFor(group);
  const locked = group.status !== "open";

  const setQty = async (item: GroupItem, quantity: number) => {
    const items = me.items
      .map((i) => (i.key === item.key ? { ...i, quantity } : i))
      .filter((i) => i.quantity > 0);
    await groupOrders.setMyItems(group._id, items);
    void qc.invalidateQueries({ queryKey: ["group-order"] });
  };

  /** Bridge: everything the user added to their normal cart becomes their share. */
  const pullFromCart = async () => {
    const mine: GroupItem[] = [
      ...me.items,
      ...cart.items.map((i) => ({
        key: `${i.productId}::${[...i.selectedOptions].sort().join("|")}`,
        productId: i.productId,
        name: i.name,
        price: i.price + i.extraPrice,
        quantity: i.quantity,
        image: i.image,
        selectedOptions: i.selectedOptions,
      })),
    ].reduce<GroupItem[]>((acc, item) => {
      const found = acc.find((a) => a.key === item.key);
      if (found) found.quantity += item.quantity;
      else acc.push({ ...item });
      return acc;
    }, []);
    await groupOrders.setMyItems(group._id, mine);
    cartActions.clear();
    void qc.invalidateQueries({ queryKey: ["group-order"] });
    toast.success("تمت إضافة أصنافك للطلب الجماعي");
  };

  const share = async () => {
    const text = `مرحبًا 👋 لنطلب معًا من ${group.storeName ?? "AHO"}.\nانضم وأضف ما تريد:\n${link}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "الطلب الجماعي — AHO", text });
        return;
      } catch {
        /* user cancelled */
      }
    }
    await navigator.clipboard.writeText(text);
    toast.success("تم نسخ رابط الطلب الجماعي");
  };

  const checkout = async () => {
    const items = group.participants.flatMap((p) => p.items);
    if (!items.length) {
      toast.error("مفيش أصناف في الطلب الجماعي لسه");
      return;
    }
    setBusy(true);
    cartActions.clear();
    for (const item of items) {
      cartActions.addItem(
        group.storeId,
        {
          _id: item.productId,
          name: item.name,
          price: item.price,
          image: item.image,
          category: "",
          isAvailable: true,
        },
        item.quantity,
        item.selectedOptions ?? [],
        0,
      );
    }
    await groupOrders.setStatus(group._id, "locked");
    setBusy(false);
    void nav({ to: "/checkout" });
  };

  return (
    <div className="pb-32">
      <PageHeader
        title="الطلب الجماعي"
        subtitle={group.storeName ?? undefined}
        backTo="/home"
        action={
          <button
            type="button"
            onClick={share}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10"
            aria-label="مشاركة الرابط"
          >
            <Share2 className="h-4 w-4 text-primary" />
          </button>
        }
      />

      <div className="space-y-4 px-5">
        <div className="rounded-3xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-muted-foreground">كود الانضمام</p>
              <p className="text-2xl font-extrabold tracking-[0.3em]">{group.code}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(group.code);
                toast.success("تم نسخ الكود");
              }}
              className="flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-xs font-extrabold"
            >
              <Copy className="h-3.5 w-3.5" /> نسخ
            </button>
          </div>
          <button
            type="button"
            onClick={share}
            className="mt-4 w-full rounded-2xl bg-accent px-4 py-3 text-sm font-extrabold text-accent-foreground"
          >
            شارك الرابط مع أصدقائك
          </button>
          {group.local && (
            <p className="mt-3 text-[11px] font-semibold text-muted-foreground">
              الوضع التجريبي: مشاركة الأصدقاء لحظيًا هتشتغل بعد تفعيل الطلب الجماعي على السيرفر.
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Stat icon={<Users className="h-4 w-4" />} label="المشاركين" value={String(totals.people)} />
          <Stat
            icon={<ShoppingBag className="h-4 w-4" />}
            label="الأصناف"
            value={String(totals.count)}
          />
          <Stat label="الإجمالي" value={formatEGP(totals.subtotal)} />
        </div>

        {group.participants.map((p) => (
          <div key={p.id} className="rounded-3xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold">{p.isMe ? "أنت" : p.name}</span>
                {p.isHost && <Crown className="h-4 w-4 text-accent" />}
              </div>
              <span className="text-sm font-extrabold text-primary">
                {formatEGP(participantSubtotal(p))}
              </span>
            </div>

            {p.items.length === 0 ? (
              <p className="mt-3 text-xs font-semibold text-muted-foreground">لسه مضافش أصناف</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {p.items.map((item) => (
                  <li key={item.key} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{item.name}</p>
                      {!!item.selectedOptions?.length && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {item.selectedOptions.join(" · ")}
                        </p>
                      )}
                      <p className="text-xs font-extrabold text-primary">
                        {formatEGP(item.price * item.quantity)}
                      </p>
                    </div>
                    {p.isMe && !locked ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="إنقاص"
                          onClick={() => void setQty(item, item.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-muted"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center text-sm font-extrabold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="زيادة"
                          onClick={() => void setQty(item, item.quantity + 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-muted"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm font-extrabold">×{item.quantity}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {!locked && (
          <div className="space-y-3">
            <Link
              to="/store/$id"
              params={{ id: group.storeId }}
              className="flex items-center justify-center rounded-2xl border border-dashed border-border py-4 text-sm font-extrabold text-primary"
            >
              أضف أصنافك من المتجر
            </Link>
            {cart.items.length > 0 && (
              <button
                type="button"
                onClick={pullFromCart}
                className="w-full rounded-2xl bg-secondary py-4 text-sm font-extrabold text-secondary-foreground"
              >
                انقل سلتي ({cart.items.length}) للطلب الجماعي
              </button>
            )}
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-16 z-20 mx-auto max-w-md px-5">
        <button
          type="button"
          onClick={checkout}
          disabled={busy || locked}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-base font-extrabold text-primary-foreground shadow-lg disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {locked ? "الطلب اتقفل" : `إتمام الطلب · ${formatEGP(totals.subtotal)}`}
        </button>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3 text-center">
      <div className="flex items-center justify-center gap-1 text-muted-foreground">
        {icon}
        <span className="text-[11px] font-bold">{label}</span>
      </div>
      <p className="mt-1 text-sm font-extrabold">{value}</p>
    </div>
  );
}
