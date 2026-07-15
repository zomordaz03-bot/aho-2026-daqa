import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useMe } from "@/lib/auth";
import { AhoLogo } from "@/components/AhoLogo";

export const Route = createFileRoute("/")({
  component: IndexPage,
  ssr: false,
});

function IndexPage() {
  const { data: me, isLoading } = useMe();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-gradient">
        <div className="animate-pulse bg-white rounded-3xl p-6 shadow-brand">
          <AhoLogo size={96} showText={false} />
        </div>
      </div>
    );
  }

  if (me) return <Navigate to="/home" replace />;
  return <Navigate to="/login" replace />;
}
