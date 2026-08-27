import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { api, ApiError, setAuthTokens } from "@/lib/api";
import { syncCartFromServer } from "@/lib/cart";
import { resolveRedirect } from "@/lib/redirect";

import { useQueryClient } from "@tanstack/react-query";
import { AhoLogo } from "@/components/AhoLogo";
import { ArrowRight, Loader2 } from "lucide-react";
import type { User } from "@/lib/types";

const searchSchema = z.object({
  phone: z.string().optional().default(""),
  otp: z
    .string()
    .optional()
    .transform((value) => value?.replace(/\D/g, "").slice(0, 6)),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/verify")({
  head: () => ({
    meta: [
      { title: "تأكيد رقم الموبايل — AHO" },
      {
        name: "description",
        content: "أدخل كود التفعيل المرسل لرقم موبايلك لإكمال تسجيل الدخول في AHO.",
      },
      { property: "og:title", content: "تأكيد رقم الموبايل — AHO" },
      {
        property: "og:description",
        content: "أدخل كود التفعيل المرسل لرقم موبايلك لإكمال تسجيل الدخول في AHO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VerifyPage,
  ssr: false,
  validateSearch: (s) => searchSchema.parse(s),
});

function VerifyPage() {
  const { phone, otp, redirect } = Route.useSearch();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [visibleOtp, setVisibleOtp] = useState(() => {
    if (otp) return otp;
    if (typeof window === "undefined") return "";
    try {
      const hint = sessionStorage.getItem("aho.otp.hint") ?? "";
      sessionStorage.removeItem("aho.otp.hint");
      return hint;
    } catch {
      return "";
    }
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(30);
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const displayOtp = visibleOtp.replace(/\D/g, "").slice(0, 6);

  // فتح الصفحة من غير رقم موبايل → رجّع المستخدم لصفحة الدخول بدل شاشة خطأ.
  useEffect(() => {
    if (!phone) nav({ to: "/login", search: { redirect: redirect ?? "" }, replace: true });
  }, [phone, redirect, nav]);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (displayOtp.length !== 6) return;
    setDigits(displayOtp.split(""));
  }, [displayOtp]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const setAt = (i: number, v: string) => {
    const val = v.replace(/\D/g, "").slice(0, 1);
    setDigits((prev) => {
      const next = [...prev];
      next[i] = val;
      return next;
    });
    if (val && i < 5) refs.current[i + 1]?.focus();
  };

  const onKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    e.preventDefault();
    const next = Array(6).fill("");
    for (let i = 0; i < text.length; i++) next[i] = text[i];
    setDigits(next);
    refs.current[Math.min(text.length, 5)]?.focus();
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError("ادخل الرمز المكون من 6 أرقام");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await api<{ user?: User; accessToken?: string; refreshToken?: string } | User>(
        "/auth/verify-otp",
        {
          method: "POST",
          body: JSON.stringify({ phone, code, client: "mobile" }),
        },
      );
      const user = "user" in result ? result.user : result;
      if ("accessToken" in result) {
        setAuthTokens({ accessToken: result.accessToken, refreshToken: result.refreshToken });
      }
      if (user) {
        await qc.cancelQueries({ queryKey: ["me"] });
        qc.setQueryData(["me"], user);
      }
      // pull the account's saved cart (or push the guest cart up) right after login
      await syncCartFromServer();
      nav({ href: resolveRedirect(redirect), replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "الرمز غير صحيح");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    try {
      const result = await api<{ message?: string; otp?: string }>("/auth/request-otp", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setVisibleOtp(result.otp ?? "");
      setCooldown(30);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر إرسال الرمز");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="pt-6 px-5 flex items-center justify-between">
        <Link to="/login" className="p-2 -m-2 rounded-full hover:bg-muted">
          <ArrowRight className="h-5 w-5" />
        </Link>
        <AhoLogo size={36} showText={false} />
      </header>

      <div className="flex-1 px-6 pt-8 pb-10">
        <h1 className="text-2xl font-black">تأكيد رقم الهاتف</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          ادخل الرمز المرسل إلى{" "}
          <span dir="ltr" className="font-bold text-foreground">
            {phone}
          </span>
        </p>

        {displayOtp && (
          <div className="mt-5 rounded-2xl border border-[var(--brand)]/20 bg-[var(--brand)]/10 px-4 py-3 text-center">
            <p className="text-xs font-semibold text-muted-foreground">رمز التحقق</p>
            <p dir="ltr" className="mt-1 text-2xl font-black tracking-[0.25em] text-[var(--brand)]">
              {displayOtp}
            </p>
          </div>
        )}

        <form onSubmit={submit} className="mt-8">
          <div dir="ltr" className="flex justify-between gap-2" onPaste={onPaste}>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                inputMode="numeric"
                maxLength={1}
                value={d}
                disabled={loading}
                onChange={(e) => setAt(i, e.target.value)}
                onKeyDown={(e) => onKey(i, e)}
                className="w-12 h-14 text-center text-xl font-bold rounded-xl border-2 border-input bg-background focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/20 disabled:opacity-60"
              />
            ))}
          </div>

          {error && (
            <p className="mt-4 text-sm text-destructive font-medium text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || resending || digits.join("").length !== 6}
            aria-busy={loading}
            className="mt-8 w-full h-12 rounded-xl bg-[var(--brand)] text-[var(--brand-foreground)] font-bold shadow-brand hover:opacity-95 active:scale-[0.99] transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "جارٍ التحقق..." : "تأكيد"}
          </button>

          <div className="mt-5 flex flex-col items-center gap-2 text-center text-sm">
            <button
              type="button"
              onClick={resend}
              disabled={cooldown > 0 || resending || loading}
              aria-busy={resending}
              className="flex items-center gap-2 font-semibold text-[var(--brand)] disabled:cursor-not-allowed disabled:text-muted-foreground"
            >
              {resending && <Loader2 className="h-4 w-4 animate-spin" />}
              {cooldown > 0
                ? `إعادة إرسال الرمز خلال ${cooldown} ثانية`
                : resending
                  ? "جارٍ الإرسال..."
                  : "إعادة إرسال الرمز"}
            </button>
            <Link
              to="/login-help"
              className="text-xs font-semibold text-muted-foreground underline"
            >
              الرمز مش واصل؟
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
