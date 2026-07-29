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
  const hasToken = Boolean(getAuthTokens()?.accessToken);
  const { data: me, isLoading } = useMe();

  if (hasToken) return <Navigate to="/home" replace />;
  if (isLoading) return null;
  if (me) return <Navigate to="/home" replace />;

  let onboarded = true;
  try {
    onboarded = localStorage.getItem("aho_onboarded") === "1";
  } catch {
    /* ignore */
  }
  if (!onboarded) return <Navigate to="/onboarding" replace />;
  return <Navigate to="/login" replace />;
}
