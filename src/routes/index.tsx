import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useMe } from "@/lib/auth";

export const Route = createFileRoute("/")({
  component: IndexPage,
  ssr: false,
});

function IndexPage() {
  const { data: me, isLoading } = useMe();

  if (isLoading) return null;

  if (me) return <Navigate to="/home" replace />;
  return <Navigate to="/login" replace />;
}

