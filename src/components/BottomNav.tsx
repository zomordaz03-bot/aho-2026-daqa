import { Link, useLocation } from "@tanstack/react-router";
import { Home, ShoppingBag, ClipboardList, CircleUserRound, Wallet } from "lucide-react";
import { useCart, cartCount } from "@/lib/cart";
import { mainHomeSearch } from "../../shared/home-navigation";

const tabs: ReadonlyArray<{
  to: "/home" | "/orders" | "/cart" | "/wallet" | "/profile";
  label: string;
  icon: typeof Home;
  isCart?: boolean;
}> = [
  { to: "/home", label: "الرئيسية", icon: Home },
  { to: "/orders", label: "طلباتي", icon: ClipboardList },
  { to: "/cart", label: "السلة", icon: ShoppingBag, isCart: true },
  { to: "/wallet", label: "AHO Pay", icon: Wallet },
  { to: "/profile", label: "حسابي", icon: CircleUserRound },
];

export function BottomNav() {
  const { pathname } = useLocation();
  const cart = useCart();
  const count = cartCount(cart.items);

  return (
    <nav
      className="aho-bottom-nav fixed inset-x-0 z-40 mx-auto w-[calc(100%-32px)] max-w-md"
      aria-label="التنقل الرئيسي"
      dir="rtl"
    >
      <ul className="grid h-full grid-cols-5 items-center gap-0.5 p-1.5">
        {tabs.map((t) => {
          const active = pathname === t.to || pathname.startsWith(t.to + "/");
          const Icon = t.icon;
          return (
            <li key={t.to}>
              <Link
                to={t.to}
                search={t.to === "/home" ? mainHomeSearch() : undefined}
                onClick={t.to === "/home" ? () => window.scrollTo({ top: 0, behavior: "instant" }) : undefined}
                aria-current={active ? "page" : undefined}
                className={`aho-bottom-nav-item relative flex h-[66px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-full text-[11px] font-bold leading-[18px] ${active ? "aho-bottom-nav-active" : ""}`}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" strokeWidth={2} />
                  {t.isCart && count > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-brand-accent text-[10px] font-bold text-brand-accent-foreground flex items-center justify-center">
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate px-0.5">{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
