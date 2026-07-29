import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { notifications, type AppNotification } from "@/lib/notifications";
import { PageHeader } from "@/components/PageHeader";
import { Bell, CheckCheck, Wallet, CreditCard, Package, Info } from "lucide-react";

export const Route = createFileRoute("/_app/notifications")({
  head: () => ({
    meta: [
      { title: "الإشعارات — AHO" },
      {
        name: "description",
        content: "كل إشعارات AHO Pay وحالة الدفع والطلبات في مكان واحد.",
      },
      { property: "og:title", content: "الإشعارات — AHO" },
      {
        property: "og:description",
        content: "تابع حالة معاملات AHO Pay وطلباتك أول بأول.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotificationsPage,
});

const ICONS = {
  wallet: Wallet,
  payment: CreditCard,
  order: Package,
  info: Info,
};

function NotificationsPage() {
  const [list, setList] = useState<AppNotification[]>([]);

  useEffect(() => {
    setList(notifications.list());
    return notifications.subscribe(setList);
  }, []);

  return (
    <div className="mx-auto w-full max-w-2xl pb-10">
      <PageHeader title="الإشعارات" subtitle="حالة الدفع والمحفظة والطلبات" />

      <div className="px-5">
        {list.length > 0 && (
          <button
            onClick={() => notifications.markAllRead()}
            className="mb-3 flex items-center gap-1.5 text-xs font-black text-[var(--brand)]"
          >
            <CheckCheck className="h-4 w-4" />
            تعليم الكل كمقروء
          </button>
        )}

        {list.length === 0 && (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center">
            <Bell className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-bold">مفيش إشعارات لسه</p>
            <p className="mt-1 text-xs text-muted-foreground">
              هنبلغك أول ما تتغير حالة أي معاملة AHO Pay.
            </p>
          </div>
        )}

        <div className="space-y-2">
          {list.map((n) => {
            const Icon = ICONS[n.kind] ?? Info;
            const body = (
              <div
                className={`flex items-start gap-3 rounded-2xl border p-4 ${
                  n.read ? "border-border bg-card" : "border-[var(--brand)]/40 bg-[var(--brand)]/5"
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    n.status === "error"
                      ? "bg-destructive/10 text-destructive"
                      : n.status === "pending"
                        ? "bg-amber-500/10 text-amber-600"
                        : "bg-[var(--brand)]/10 text-[var(--brand)]"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold">{n.title}</p>
                  {n.body && (
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {n.body}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {new Date(n.createdAt).toLocaleString("ar-EG", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              </div>
            );

            return n.href ? (
              <Link
                key={n.id}
                to={n.href}
                onClick={() => notifications.markRead(n.id)}
                className="block"
              >
                {body}
              </Link>
            ) : (
              <button
                key={n.id}
                onClick={() => notifications.markRead(n.id)}
                className="block w-full text-start"
              >
                {body}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
