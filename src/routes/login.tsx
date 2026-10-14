import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { api, ApiError, setAuthTokens } from "@/lib/api";
import { AhoLogo } from "@/components/AhoLogo";
import { isSafeRedirect, peekRedirect } from "@/lib/redirect";
import { sendOtp, setPendingAuth } from "@/lib/otp";
import { Loader2, Mail, Shield, Zap, Handshake, Lock, Eye, EyeOff } from "lucide-react";
import type { User } from "@/lib/types";

type LoginResponse = { user?: User; accessToken?: string; refreshToken?: string };

const REVIEW_ACCOUNTS = ["admin1@gmail.com"];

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
  const nav = useNavigate();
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
      const result = await api<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: cleaned, password, client: "web" }),
      });
      // Store-review demo account: reviewers can't receive the email code.
      if (REVIEW_ACCOUNTS.includes(cleaned) && result?.accessToken) {
        setAuthTokens({ accessToken: result.accessToken, refreshToken: result.refreshToken });
        window.location.replace(backTo || "/home");
        return;
      }
      await sendOtp(cleaned, "login");
      setPendingAuth({
        email: cleaned,
        purpose: "login",
        user: result?.user,
        accessToken: result?.accessToken,
        refreshToken: result?.refreshToken,
        redirect: backTo,
      });
      nav({ to: "/verify", search: { email: cleaned, redirect: backTo }, replace: true });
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
    <div className="min-h-screen flex flex-col bg-background">
      {/* Hero brand header */}
      <div className="relative bg-brand-gradient text-white overflow-hidden pt-12 pb-24 px-6">
        <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-20 -right-10 w-72 h-72 rounded-full bg-[var(--brand-accent)]/25 blur-3xl" />
        <div className="relative mx-auto flex max-w-md flex-col items-center text-center gap-4">
          <div className="bg-white rounded-3xl p-4 shadow-brand">
            <AhoLogo size={80} showText={false} />
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tight text-white">AHO</h1>
            <p className="text-xs font-semibold tracking-[0.25em] text-white/95 mt-1">
              ALL HOME ORDERS
            </p>
          </div>
          <p className="text-white/90 text-sm max-w-xs">
            اطلب كل احتياجات بيتك من مكان واحد — بسرعة، أمان، وثقة.
          </p>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md flex-1 -mt-12 px-5">
        <form
          onSubmit={submit}
          className="bg-card rounded-3xl border border-border p-6 pt-7 shadow-brand"
        >
          <h2 className="text-lg font-bold mb-1">تسجيل الدخول</h2>

          <p className="text-sm text-muted-foreground mb-5">
            ادخل بريدك الإلكتروني وكلمة المرور، وهنبعتلك كود تحقق على بريدك
          </p>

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
                className="w-full h-12 rounded-xl border border-input bg-background pr-10 pl-4 text-base focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:border-transparent text-left disabled:opacity-60"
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
                className="w-full h-12 rounded-xl border border-input bg-background pr-10 pl-11 text-base focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:border-transparent text-right disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {error && <p className="mt-3 text-sm text-destructive font-medium">{error}</p>}

          <button
            type="submit"
            disabled={loading || !email.trim() || !password}
            aria-busy={loading}
            className="mt-5 w-full h-12 rounded-xl bg-[var(--brand)] text-[var(--brand-foreground)] font-bold text-base shadow-brand hover:opacity-95 active:scale-[0.99] transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "جارٍ تسجيل الدخول..." : "دخول"}
          </button>

          <Link
            to="/register"
            search={{ redirect: backTo }}
            className="mt-4 block text-center text-sm font-bold text-[var(--brand)]"
          >
            معندكش حساب؟ سجّل دلوقتي
          </Link>

          <Link
            to="/login-help"
            className="mt-3 block text-center text-sm font-semibold text-muted-foreground"
          >
            مش عارف تدخل؟ اضغط هنا
          </Link>
        </form>

        {/* value props */}
        <div className="mt-6 grid grid-cols-3 gap-2 pb-8">
          {[
            { icon: Zap, label: "سرعة", color: "var(--brand-accent)" },
            { icon: Shield, label: "أمان", color: "var(--brand)" },
            { icon: Handshake, label: "ثقة", color: "var(--brand-accent)" },
          ].map((f) => (
            <div key={f.label} className="rounded-2xl border border-border bg-card p-3 text-center">
              <f.icon className="h-5 w-5 mx-auto mb-1" style={{ color: f.color }} />
              <p className="text-xs font-bold">{f.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
