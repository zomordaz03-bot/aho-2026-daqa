import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useMe } from "@/lib/auth";
import { getAccessToken } from "@/lib/api";

export const Route = createFileRoute("/")({
  component: IndexPage,
  ssr: false,
});

function IndexPage() {
  // Cold start: if a session token is already on the device we redirect
  // immediately instead of waiting for /auth/me to answer. This removes a full
  // network round-trip from the launch path (WebView/APK included).
  const hasToken = Boolean(getAccessToken());
  const { data: me, isLoading } = useMe();

  // First launch always shows the onboarding story, even before we know
  // anything about the session.
  let onboarded = false;
  try {
    onboarded = localStorage.getItem("aho_onboarded") === "1";
  } catch {
    onboarded = true;
  }
  if (!onboarded) return <Navigate to="/onboarding" replace />;

  if (hasToken) return <Navigate to="/home" replace />;
  if (isLoading) return null;
  if (me) return <Navigate to="/home" replace />;
  return <Navigate to="/login" replace />;

}
