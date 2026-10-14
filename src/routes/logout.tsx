import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { useLogout } from "@/lib/auth";
import { AhoLogo } from "@/components/AhoLogo";
import { peekRedirect, rememberRedirect } from "@/lib/redirect";
import { LogOut, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/logout")({
  head: () => ({
    meta: [
      { title: "تسجيل الخروج | AHO" },
      { name: "description", content: "تسجيل الخروج من حسابك في تطبيق AHO - All Home Orders." },
      { property: "og:title", content: "تسجيل الخروج | AHO" },
      {
        property: "og:description",
        content: "تسجيل الخروج من حسابك في تطبيق AHO - All Home Orders.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LogoutPage,
});

type Phase = "confirm" | "working" | "done";

function LogoutPage() {
  const logout = useLogout();
  const nav = useNavigate();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("confirm");

  async function confirmLogout() {
    setPhase("working");
    // keep the page the user was on so we can bring them back after login
    const backTo = peekRedirect();
    await logout();
    // wipe any remaining session artifacts from this device
    try {
      window.localStorage.removeItem("aho_auth_tokens");
      window.sessionStorage.clear();
      document.cookie = "aho_token=; Max-Age=0; path=/";
    } catch {
      /* ignore */
    }
    if (backTo) rememberRedirect(backTo);
    await router.invalidate();
    setPhase("done");
    setTimeout(
      () => nav({ to: "/login", search: { redirect: backTo ?? undefined }, replace: true }),
      900,
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-6 text-center">
      <div className="rounded-3xl bg-card p-6 shadow-brand">
        <AhoLogo size={40} />
      </div>

      {phase === "confirm" && (
        <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
            <AlertTriangle className="h-7 w-7 text-destructive" />
          </div>
          <h1 className="mt-4 text-lg font-black text-foreground">متأكد إنك عايز تسجّل الخروج؟</h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            هنقفل الجلسة ونمسح بيانات الدخول من الجهاز، وهنرجّعك لنفس الصفحة دي تلقائيًا أول ما
            تسجّل دخول تاني.
          </p>
          <div className="mt-6 space-y-2">
            <button
              onClick={confirmLogout}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-destructive font-bold text-white"
            >
              <LogOut className="h-4 w-4" />
              أيوه، سجّل خروج
            </button>
            <button
              onClick={() => router.history.back()}
              className="h-12 w-full rounded-2xl border border-border bg-background font-bold text-foreground"
            >
              رجوع
            </button>
          </div>
        </div>
      )}

      {phase === "working" && (
        <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          جارٍ تسجيل الخروج...
        </div>
      )}

      {phase === "done" && (
        <div className="flex flex-col items-center gap-2">
          <CheckCircle2 className="h-10 w-10 text-emerald-500" />
          <p className="text-sm font-bold text-foreground">تم تسجيل الخروج بنجاح</p>
          <p className="text-xs text-muted-foreground">جارٍ تحويلك لصفحة الدخول...</p>
        </div>
      )}
    </div>
  );
}
