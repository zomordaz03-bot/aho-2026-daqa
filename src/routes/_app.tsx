import { createFileRoute, Outlet, Navigate } from "@tanstack/react-router";
import { useMe } from "@/lib/auth";
import { BottomNav } from "@/components/BottomNav";
import { AhoLogo } from "@/components/AhoLogo";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
  ssr: false,
});

function AppLayout() {
  const { data: me, isLoading } = useMe();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse">
          <AhoLogo size={64} />
        </div>
      </div>
    );
  }

  if (!me) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-background pb-20">
      <Outlet />
      <BottomNav />
    </div>
  );
}
