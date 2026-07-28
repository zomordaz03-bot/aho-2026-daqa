import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useLogout } from "@/lib/auth";
import { AhoLogo } from "@/components/AhoLogo";
import { LogOut } from "lucide-react";

export const Route = createFileRoute("/logout")({
  head: () => ({
    meta: [
      { title: "تسجيل الخروج | AHO" },
      { name: "description", content: "تسجيل الخروج من حسابك في تطبيق AHO - All Home Order." },
      { property: "og:title", content: "تسجيل الخروج | AHO" },
      { property: "og:description", content: "تسجيل الخروج من حسابك في تطبيق AHO - All Home Order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LogoutPage,
});

function LogoutPage() {
  const logout = useLogout();
  const nav = useNavigate();
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      await logout();
      if (!active) return;
      setDone(true);
      nav({ to: "/login", replace: true });
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div className="rounded-3xl bg-card p-6 shadow-brand">
        <AhoLogo className="h-10 w-auto" />
      </div>
      <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
        <LogOut className="h-4 w-4" />
        {done ? "تم تسجيل الخروج بنجاح" : "جارٍ تسجيل الخروج..."}
      </div>
    </div>
  );
}
