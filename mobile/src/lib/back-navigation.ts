export const HOME = "/(tabs)/home";

/** No-history/deep-link fallback stays inside the app. */
export function backFallback(pathname: string): string {
  const path = pathname.replace(/\/\([^/]+\)/g, "") || "/";
  if (["/register", "/forgot-password", "/verify"].includes(path)) return "/(auth)/login";
  if (path === "/checkout") return "/cart";
  if (path === "/address-form") return "/addresses";
  if (path === "/notification-settings") return "/settings";
  if (path === "/order-success" || /^\/(order|receipt|review)\//.test(path)) return "/(tabs)/orders";
  if (["/about", "/privacy", "/terms", "/support", "/contact", "/partner", "/settings", "/referral", "/aho-plus", "/addresses", "/favorites", "/coupons"].includes(path)) return "/(tabs)/profile";
  return HOME;
}

type BackRouter = { canGoBack: () => boolean; back: () => void; replace: (path: never) => void };

export function goBackSafely(router: BackRouter, pathname: string) {
  // Completed checkout must never reopen a payment/checkout screen.
  if (pathname === "/order-success") {
    router.replace(backFallback(pathname) as never);
  } else if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(backFallback(pathname) as never);
  }
}