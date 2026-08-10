import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/Skeletons";
import { favorites, useFavorites } from "@/lib/favorites";
import { formatEGP } from "@/lib/format";
import { Heart, Store as StoreIcon, Trash2 } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_app/favorites")({
  head: () => ({
    meta: [
      { title: "المفضلة — AHO" },
      {
        name: "description",
        content: "متاجرك وأصنافك المفضلة في تطبيق AHO للطلب السريع في الدقهلية.",
      },
      { property: "og:title", content: "المفضلة — AHO" },
      { property: "og:description", content: "ارجع لمتاجرك المفضلة واطلب في ثواني." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const favs = useFavorites();
  const [tab, setTab] = useState<"stores" | "products">("stores");

  const empty =
    (tab === "stores" && favs.stores.length === 0) ||
    (tab === "products" && favs.products.length === 0);

  return (
    <div className="pb-10">
      <PageHeader
        title="المفضلة"
        subtitle="كل اللي حبيته في مكان واحد"
        action={
          favs.stores.length + favs.products.length > 0 ? (
            <button
              onClick={() => favorites.clear()}
              className="flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[11px] font-bold text-muted-foreground"
            >
              <Trash2 className="h-3.5 w-3.5" /> مسح
            </button>
          ) : undefined
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2 px-5">
        {(
          [
            ["stores", `المتاجر (${favs.stores.length})`],
            ["products", `الأصناف (${favs.products.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-2xl py-2.5 text-xs font-black transition ${
              tab === key
                ? "bg-brand-gradient text-white shadow-brand"
                : "border border-border bg-card text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="px-5">
        {empty && (
          <EmptyState
            icon={<Heart className="h-7 w-7 text-[var(--brand)]" />}
            title="مفيش حاجة في المفضلة"
            message="اضغط على القلب في أي متجر أو صنف عشان يتحفظ هنا."
            action={
              <Link
                to="/restaurants"
                search={{ q: "", type: "all", category: "", open: false }}
                className="rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand"
              >
                تصفح المتاجر
              </Link>
            }
          />
        )}

        {tab === "stores" && favs.stores.length > 0 && (
          <ul className="space-y-3">
            {favs.stores.map((s) => (
              <li
                key={s.id}
                className="flex items-center gap-3 rounded-3xl border border-border bg-card p-3 shadow-sm"
              >
                <Link
                  to="/store/$id"
                  params={{ id: s.id }}
                  search={{ q: "", cat: "", sort: "default", available: false }}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  {s.logo ? (
                    <img src={s.logo} alt="" className="h-12 w-12 rounded-2xl object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand)]/10">
                      <StoreIcon className="h-5 w-5 text-[var(--brand)]" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-black">{s.name}</span>
                    <span className="block text-[11px] font-semibold text-muted-foreground">
                      متجر مفضل
                    </span>
                  </span>
                </Link>
                <button
                  aria-label="إزالة من المفضلة"
                  onClick={() => favorites.toggleStore(s)}
                  className="shrink-0 rounded-full p-2 text-[var(--brand-accent)]"
                >
                  <Heart className="h-5 w-5 fill-current" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {tab === "products" && favs.products.length > 0 && (
          <ul className="space-y-3">
            {favs.products.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-3xl border border-border bg-card p-3 shadow-sm"
              >
                <Link
                  to="/product/$id"
                  params={{ id: p.id }}
                  search={{ store: p.storeId }}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  {p.image && (
                    <img src={p.image} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-black">{p.name}</span>
                    <span className="block text-[11px] font-black text-[var(--brand)]">
                      {formatEGP(p.price)}
                    </span>
                  </span>
                </Link>
                <button
                  aria-label="إزالة من المفضلة"
                  onClick={() => favorites.toggleProduct(p)}
                  className="shrink-0 rounded-full p-2 text-[var(--brand-accent)]"
                >
                  <Heart className="h-5 w-5 fill-current" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
