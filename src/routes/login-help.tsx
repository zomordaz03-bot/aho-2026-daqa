import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { AhoLogo } from "@/components/AhoLogo";
import { ArrowRight, Loader2, MessageCircleQuestion, Phone, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/login-help")({
  component: LoginHelpPage,
  ssr: false,
  head: () => ({
    meta: [
      { title: "استعادة الدخول | AHO - All Home Order" },
      {
        name: "description",
        content:
          "مش قادر تدخل حسابك في AHO؟ أعد إرسال رمز التحقق إلى رقم هاتفك أو تواصل مع الدعم لاستعادة الوصول.",
      },
      { property: "og:title", content: "استعادة الدخول | AHO" },
      {
        property: "og:description",
        content: "أعد إرسال رمز التحقق الخاص بحسابك في AHO أو تواصل مع الدعم.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function LoginHelpPage() {
  const nav = useNavigate();
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);
    const cleaned = phone.trim();
    if (!/^(01\d{9}|\+201\d{9})$/.test(cleaned)) {
      setError("رقم الهاتف غير صحيح. مثال: 01012345678");
      return;
    }
    setLoading(true);
    try {
      const result = await api<{ otp?: string }>("/auth/request-otp", {
        method: "POST",
        body: JSON.stringify({ phone: cleaned }),
      });
      const otp = String(result.otp ?? "").replace(/\D/g, "").slice(0, 6);
      setSent(true);
      nav({ to: "/verify", search: { phone: cleaned, otp: otp || undefined } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر إرسال رابط الاستعادة");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between px-5 pt-6">
        <Link to="/login" className="-m-2 rounded-full p-2 hover:bg-muted" aria-label="رجوع">
          <ArrowRight className="h-5 w-5" />
        </Link>
        <AhoLogo size={36} showText={false} />
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-6 pt-8 pb-12">
        <h1 className="text-2xl font-black">استعادة الدخول</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          حسابك في AHO مربوط برقم هاتفك — مفيش كلمة مرور. اكتب رقمك وهنبعتلك رمز دخول
          جديد فوراً.
        </p>

        <form
          onSubmit={submit}
          className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-brand"
        >
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground">رقم الهاتف</span>
            <div className="relative mt-1.5">
              <Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="tel"
                dir="ltr"
                inputMode="numeric"
                placeholder="01012345678"
                value={phone}
                disabled={loading}
                onChange={(e) => setPhone(e.target.value)}
                className="h-12 w-full rounded-xl border border-input bg-background pl-4 pr-10 text-right text-base focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--brand)] disabled:opacity-60"
              />
            </div>
          </label>

          {error && <p className="mt-3 text-sm font-medium text-destructive">{error}</p>}
          {sent && !error && (
            <p className="mt-3 text-sm font-medium text-emerald-600">
              تم إرسال رمز الدخول بنجاح.
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !phone.trim()}
            aria-busy={loading}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] text-base font-bold text-[var(--brand-foreground)] shadow-brand transition hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {loading ? "جارٍ الإرسال..." : "أرسل رمز دخول جديد"}
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-sm font-bold">
            <MessageCircleQuestion className="h-4 w-4 text-[var(--brand-accent)]" />
            لسه الرمز مش واصل؟
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
            <li>• اتأكد إن الرقم مكتوب صح ويبدأ بـ 01.</li>
            <li>• استنى دقيقة وجرب تبعت الرمز تاني.</li>
            <li>• اتأكد إن شبكة الموبايل شغالة ومفيش حظر للرسائل.</li>
          </ul>
          <Link
            to="/login"
            className="mt-4 inline-block text-sm font-semibold text-[var(--brand)]"
          >
            الرجوع لتسجيل الدخول
          </Link>
        </div>
      </main>
    </div>
  );
}
