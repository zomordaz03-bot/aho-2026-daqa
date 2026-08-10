import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useMe } from "@/lib/auth";
import { getAccessToken } from "@/lib/api";
import { isOnboarded } from "@/lib/onboarding";
import { AhoLogo } from "@/components/AhoLogo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AHO — All Home Order" },
      {
        name: "description",
        content: "أول تطبيق طلبات وتوصيل في محافظة الدقهلية. كل طلبات البيت من مكان واحد.",
      },
      { property: "og:title", content: "AHO — All Home Order" },
      {
        property: "og:description",
        content: "أول تطبيق طلبات وتوصيل في محافظة الدقهلية. كل طلبات البيت من مكان واحد.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IndexPage,
  ssr: false,
});

function BrandBoot() {
  // Never show a blank white frame while we resolve the session: a short
  // branded fade keeps the launch feeling continuous.
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-background animate-fade-in">
      <AhoLogo size={64} />
      <div className="h-1 w-28 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/2 rounded-full bg-brand-gradient animate-[aho-boot_1.1s_ease-in-out_infinite]" />
      </div>
      <style>{`
        @keyframes aho-boot {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(220%); }
        }
      `}</style>
    </div>
  );
}

function IndexPage() {
  // Cold start: if a session token is already on the device we redirect
  // immediately instead of waiting for /auth/me to answer.
  const hasToken = Boolean(getAccessToken());
  const { data: me, isLoading } = useMe();

  // First launch always shows the onboarding story.
  if (!isOnboarded()) return <Navigate to="/onboarding" replace />;

  if (hasToken) return <Navigate to="/home" replace />;
  if (isLoading) return <BrandBoot />;
  if (me) return <Navigate to="/home" replace />;
  return <Navigate to="/login" replace />;
}
