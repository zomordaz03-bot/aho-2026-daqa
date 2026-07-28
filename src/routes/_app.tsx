import { createFileRoute, Outlet, Navigate } from "@tanstack/react-router";
import { useMe } from "@/lib/auth";
import { BottomNav } from "@/components/BottomNav";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
  ssr: false,
});

function AppLayout() {
  const { data: me, isLoading } = useMe();

  if (isLoading) return null;


  if (!me) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-background pb-20">
      <Outlet />
      <BottomNav />
    </div>
  );
}
