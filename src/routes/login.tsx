import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { passwordLogin } from "@/lib/password-login";
import { AhoLogo } from "@/components/AhoLogo";
import { Button } from "@/components/ui/button";
import { isSafeRedirect, peekRedirect } from "@/lib/redirect";
import { clearPendingAuth } from "@/lib/otp";
import { Loader2, Mail, ArrowRight, Lock, Eye, EyeOff } from "lucide-react";

const loginSearchSchema = z.object({
  redirect: fallback(z.string().optional(), undefined).optional(),
});

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — AHO" },
      {
        name: "description",
        content: "سجّل دخولك ببريدك الإلكتروني وكلمة المرور واستمتع بالطلب والتوصيل السريع من AHO.",
      },
      { property: "og:title", content: "تسجيل الدخول — AHO" },
      {
        property: "og:description",
        content: "سجّل دخولك ببريدك الإلكتروني وكلمة المرور واستمتع بالطلب والتوصيل السريع من AHO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
  ssr: false,
  validateSearch: zodValidator(loginSearchSchema),
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const backTo = isSafeRedirect(redirect) ? redirect : (peekRedirect() ?? undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setError("البريد الإلكتروني غير صحيح. مثال: name@example.com");
      return;
    }
    if (password.length < 6) {
      setError("كلمة المرور لازم تكون 6 حروف أو أرقام على الأقل");
      return;
    }
    setLoading(true);
    try {
      await passwordLogin(cleaned, password);
      clearPendingAuth();
      window.location.replace(backTo || "/home");
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : e instanceof Error
            ? e.message
            : "تعذر تسجيل الدخول",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-card" dir="rtl">
      <header className="relative bg-brand text-brand-foreground px-6 pb-8 pt-16">
        <Button asChild variant="ghost" size="icon" className="absolute top-4 right-4 text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground">
          <Link to="/home" aria-label="رجوع"><ArrowRight /></Link>
        </Button>
        <div className="mx-auto max-w-md text-center">
          <div className="flex items-center justify-center gap-5" dir="ltr">
            <div className="flex h-[86px] w-[86px] shrink-0 items-center justify-center rounded-lg bg-card p-2"><AhoLogo size={70} fluid={false} showText={false} /></div>
            <div className="text-left">
              <h1 className="text-4xl font-black">AHO</h1>
              <p className="mt-1 text-xs font-semibold">ALL HOME ORDERS</p>
            </div>
          </div>
          <p className="mt-5 text-base font-semibold leading-7">دايما جمبك.. دايما في خدمتك</p>
          <div className="mx-auto mt-5 h-0.5 w-10 bg-brand-accent" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-md px-7 pt-8 pb-8">
        <form onSubmit={submit}>
          <h2 className="text-2xl font-bold mb-2">تسجيل الدخول</h2>
          <p className="text-sm text-muted-foreground mb-7">ادخل بريدك الإلكتروني وكلمة المرور</p>
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground">البريد الإلكتروني</span>
            <div className="mt-1.5 relative">
              <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="email"
                dir="ltr"
                inputMode="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                disabled={loading}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 rounded-lg border border-input bg-background pr-10 pl-4 text-base focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent text-left disabled:opacity-60"
              />
            </div>
          </label>

          <label className="mt-4 block">
            <span className="text-xs font-semibold text-muted-foreground">كلمة المرور</span>
            <div className="mt-1.5 relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                disabled={loading}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 rounded-lg border border-input bg-background pr-10 pl-11 text-base focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent text-right disabled:opacity-60"
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-1 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </label>

          <Button asChild variant="link" className="mt-2 px-0">
            <Link to="/forgot-password">نسيت كلمة المرور؟</Link>
          </Button>

          {error && <p className="mt-3 text-sm text-destructive font-medium">{error}</p>}

          <Button
            type="submit"
            disabled={loading || !email.trim() || !password}
            aria-busy={loading}
            className="mt-4 w-full h-12 rounded-lg font-bold text-base"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
          </Button>
          <div className="mt-6 border-t border-border pt-6 text-center">
            <p className="text-sm text-muted-foreground mb-4">معندكش حساب؟</p>
            <Button asChild variant="outline" className="w-full h-12 rounded-lg text-brand font-bold">
              <Link to="/register" search={{ redirect: backTo }}>إنشاء حساب جديد</Link>
            </Button>
          </div>
          <Button asChild variant="link" className="mt-4 w-full text-muted-foreground text-sm">
            <Link to="/login-help">مش عارف تدخل؟ اضغط هنا</Link>
          </Button>
        </form>
      </main>
    </div>
  );
}
