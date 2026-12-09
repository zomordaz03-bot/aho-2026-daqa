import { Link, useLocation } from "@tanstack/react-router";
import { Home, ShoppingBag, Search, CircleUserRound, Wallet } from "lucide-react";
import { useCart, cartCount } from "@/lib/cart";
import { mainHomeSearch } from "../../shared/home-navigation";

// Same order as the mobile app (from the start edge): Home always sits in the exact middle.
const tabs: ReadonlyArray<{
  to: "/home" | "/search" | "/cart" | "/wallet" | "/profile";
  label: string;
  icon: typeof Home;
  isCart?: boolean;
}> = [
  { to: "/profile", label: "حسابي", icon: CircleUserRound },
  { to: "/wallet", label: "AHO Pay", icon: Wallet },
  { to: "/home", label: "الرئيسية", icon: Home },
  { to: "/cart", label: "السلة", icon: ShoppingBag, isCart: true },
  { to: "/search", label: "البحث", icon: Search },
];

export function BottomNav() {
  const { pathname } = useLocation();
  const cart = useCart();
  const count = cartCount(cart.items);

  return (
    <nav
      className="fixed inset-x-0 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 mx-auto w-[calc(100%-32px)] max-w-md rounded-full border border-border bg-card shadow-[0_6px_20px_rgba(0,0,0,0.14)]"
      aria-label="التنقل الرئيسي"
      dir="rtl"
    >
      <ul className="grid h-[68px] grid-cols-5 items-center px-1.5">
        {tabs.map((t) => {
          const active = pathname === t.to || pathname.startsWith(t.to + "/");
          const Icon = t.icon;
          const isHome = t.to === "/home";
          return (
            <li key={t.to} className="flex h-full min-w-0 items-center justify-center">
              <Link
                to={t.to}
                search={isHome ? mainHomeSearch() : t.to === "/search" ? {} : undefined}
                onClick={isHome ? () => window.scrollTo({ top: 0, behavior: "instant" }) : undefined}
                aria-current={active ? "page" : undefined}
                aria-label={t.label}
                className="flex w-full min-w-0 flex-col items-center justify-center gap-0.5"
              >
                {isHome ? (
                  <span className={`-mt-7 flex h-[60px] w-[60px] items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground shadow-[0_4px_12px_rgba(30,64,175,0.4)] ${active ? "ring-2 ring-brand-accent" : ""}`}>
                    <Icon className="h-7 w-7" strokeWidth={2.2} />
                  </span>
                ) : (
                  <>
                    <span className={`relative ${active ? "text-primary" : "text-muted-foreground"}`}>
                      <Icon className="h-6 w-6" strokeWidth={2} />
                      {t.isCart && count > 0 && (
                        <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-accent px-1 text-[10px] font-bold text-brand-accent-foreground">
                          {count > 99 ? "99+" : count}
                        </span>
                      )}
                    </span>
                    <span className={`max-w-full truncate px-0.5 text-[11px] font-bold leading-4 ${active ? "text-primary" : "text-muted-foreground"}`}>{t.label}</span>
                  </>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
