import { Link, useLocation } from "@tanstack/react-router";
import { Home, ShoppingBag, ClipboardList, User as UserIcon, Wallet } from "lucide-react";
import { useCart, cartCount } from "@/lib/cart";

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
  { to: "/profile", label: "حسابي", icon: UserIcon },
];

export function BottomNav() {
  const { pathname } = useLocation();
  const cart = useCart();
  const count = cartCount(cart.items);

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80"
      dir="rtl"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {tabs.map((t) => {
          const active = pathname === t.to || pathname.startsWith(t.to + "/");
          const Icon = t.icon;
          return (
            <li key={t.to}>
              <Link
                to={t.to}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                  active ? "text-[var(--brand)]" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
                  {t.isCart && count > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--brand-accent)] text-[10px] font-bold text-[var(--brand-accent-foreground)] flex items-center justify-center">
                      {count}
                    </span>
                  )}
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
