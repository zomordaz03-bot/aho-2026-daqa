import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { AhoLogo } from "@/components/AhoLogo";
import { isSafeRedirect, peekRedirect } from "@/lib/redirect";
import { sendOtp, setPendingAuth } from "@/lib/otp";
import { Loader2, Phone, Mail, Lock, User as UserIcon, Eye, EyeOff, ArrowRight } from "lucide-react";
import type { User } from "@/lib/types";

type RegisterResponse = { user?: User; accessToken?: string; refreshToken?: string };

const searchSchema = z.object({
  redirect: fallback(z.string().optional(), undefined).optional(),
});

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "إنشاء حساب — AHO" },
      {
        name: "description",
        content: "اعمل حساب جديد على AHO ببريدك الإلكتروني وكلمة مرور وابدأ تطلب كل احتياجات بيتك.",
      },
      { property: "og:title", content: "إنشاء حساب — AHO" },
      {
        property: "og:description",
        content: "اعمل حساب جديد على AHO ببريدك الإلكتروني وكلمة مرور وابدأ تطلب كل احتياجات بيتك.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
  ssr: false,
  validateSearch: zodValidator(searchSchema),
});

function RegisterPage() {
  const nav = useNavigate();
  const { redirect } = Route.useSearch();
  const backTo = isSafeRedirect(redirect) ? redirect : (peekRedirect() ?? undefined);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedPhone = phone.trim();
    const cleanedEmail = email.trim().toLowerCase();
    if (name.trim().length < 2) {
      setError("اكتب اسمك بالكامل");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanedEmail)) {
      setError("البريد الإلكتروني غير صحيح. مثال: name@example.com");
      return;
    }
    if (!/^(01\d{9}|\+201\d{9})$/.test(cleanedPhone)) {
      setError("رقم الهاتف غير صحيح. مثال: 01012345678");
      return;
    }
    if (password.length < 6) {
      setError("كلمة المرور لازم تكون 6 حروف أو أرقام على الأقل");
      return;
    }
    if (password !== confirm) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }
    setLoading(true);
    try {
      const result = await api<RegisterResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: cleanedEmail,
          phone: cleanedPhone,
          password,
          client: "web",
        }),
      });
      await sendOtp(cleanedEmail, "register");
      setPendingAuth({
        email: cleanedEmail,
        purpose: "register",
        user: result?.user,
        accessToken: result?.accessToken,
        refreshToken: result?.refreshToken,
        redirect: backTo,
      });
      nav({ to: "/verify", search: { email: cleanedEmail, redirect: backTo }, replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "تعذر إنشاء الحساب",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="pt-6 px-5 flex items-center justify-between">
        <Link to="/login" search={{ redirect: backTo }} className="p-2 -m-2 rounded-full hover:bg-muted">
          <ArrowRight className="h-5 w-5" />
        </Link>
        <AhoLogo size={36} showText={false} />
      </header>

      <div className="mx-auto w-full max-w-md flex-1 px-5 pt-6 pb-10">
        <h1 className="text-2xl font-black">إنشاء حساب جديد</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          اكتب بياناتك وكلمة مرور واستخدمها في الدخول بعد كده
        </p>

        <form onSubmit={submit} className="mt-6 bg-card rounded-3xl border border-border p-6 shadow-brand">
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground">الاسم بالكامل</span>
            <div className="mt-1.5 relative">
              <UserIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={name}
                disabled={loading}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-12 rounded-xl border border-input bg-background pr-10 pl-4 text-base focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:border-transparent text-right disabled:opacity-60"
              />
            </div>
          </label>

          <label className="mt-4 block">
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
            <span className="text-xs font-semibold text-muted-foreground">رقم الهاتف</span>
            <div className="mt-1.5 relative">
              <Phone className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="tel"
                dir="ltr"
                inputMode="numeric"
                placeholder="01012345678"
                value={phone}
                disabled={loading}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-12 rounded-xl border border-input bg-background pr-10 pl-4 text-base focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:border-transparent text-right disabled:opacity-60"
              />
            </div>
          </label>

          <label className="mt-4 block">
            <span className="text-xs font-semibold text-muted-foreground">كلمة المرور</span>
            <div className="mt-1.5 relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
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

          <label className="mt-4 block">
            <span className="text-xs font-semibold text-muted-foreground">تأكيد كلمة المرور</span>
            <div className="mt-1.5 relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirm}
                disabled={loading}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full h-12 rounded-xl border border-input bg-background pr-10 pl-4 text-base focus:outline-none focus:ring-2 focus:ring-[var(--brand)] focus:border-transparent text-right disabled:opacity-60"
              />
            </div>
          </label>

          {error && <p className="mt-3 text-sm text-destructive font-medium">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="mt-5 w-full h-12 rounded-xl bg-[var(--brand)] text-[var(--brand-foreground)] font-bold text-base shadow-brand hover:opacity-95 active:scale-[0.99] transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "جارٍ إنشاء الحساب..." : "إنشاء الحساب"}
          </button>

          <Link
            to="/login"
            search={{ redirect: backTo }}
            className="mt-4 block text-center text-sm font-semibold text-[var(--brand)]"
          >
            عندي حساب بالفعل
          </Link>
        </form>
      </div>
    </div>
  );
}
