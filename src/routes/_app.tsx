import { createFileRoute, Outlet, Navigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useMe } from "@/lib/auth";
import { BottomNav } from "@/components/BottomNav";
import { PaymentWatcher } from "@/components/PaymentWatcher";
import { rememberRedirect, peekRedirect, isSafeRedirect } from "@/lib/redirect";
import { isOnboarded } from "@/lib/onboarding";
import { useAutoLocation } from "@/lib/geolocation";

/** يلتقط موقع العميل مرة واحدة عند فتح التطبيق (بعد سماح المستخدم) */
function AutoLocation() {
  useAutoLocation();
  return null;
}

export const Route = createFileRoute("/_app")({
  component: AppLayout,
  ssr: false,
});

/** صفحات التصفح المتاحة للزائر بدون تسجيل دخول */
const GUEST_PATHS = [
  "/home",
  "/categories",
  "/restaurants",
  "/search",
  "/offers",
  "/store",
  "/product",
  "/about",
  "/help",
  "/privacy",
  "/terms",
  "/partner",
];

function isGuestPath(pathname: string) {
  return GUEST_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function AppLayout() {
  const { data: me, isLoading } = useMe();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const href = useRouterState({
    select: (s) => `${s.location.pathname}${s.location.searchStr ?? ""}`,
  });

  useEffect(() => {
    if (me) rememberRedirect(href);
  }, [me, href]);

  // First launch always shows the welcome story, even on a deep link.
  if (!isOnboarded()) return <Navigate to="/onboarding" replace />;

  if (isLoading) return null;

  if (!me && !isGuestPath(pathname)) {
    // `href` can already be the /login URL while the redirect is settling —
    // never feed that back in, otherwise the query string nests infinitely.
    const target = (isSafeRedirect(href) ? href : peekRedirect()) || "/home";
    rememberRedirect(target);
    return <Navigate to="/login" search={{ redirect: target }} replace />;
  }

  return (
    <div className="min-h-screen bg-background pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      {/* على الشاشات الكبيرة نحصر المحتوى في عمود مركزي بدل ما يتمدد على العرض كله */}
      <div className="mx-auto w-full max-w-5xl">
        <Outlet />
      </div>
      <BottomNav />
      <PaymentWatcher />
      <AutoLocation />
    </div>
  );
}
