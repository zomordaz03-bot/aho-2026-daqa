import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { api, setAuthTokens } from "@/lib/api";
import type { User } from "@/lib/types";
import { syncCartFromServer } from "@/lib/cart";
import { AhoLogo } from "@/components/AhoLogo";
import { resolveRedirect } from "@/lib/redirect";
import { clearPendingAuth, getPendingAuth, requestRegisterCode } from "@/lib/otp";

type RegisterResponse = { user?: User; accessToken?: string; refreshToken?: string; tokens?: { accessToken?: string; refreshToken?: string } };
import { Loader2, MailCheck } from "lucide-react";

const searchSchema = z.object({
  email: z.string().optional().default(""),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/verify")({
  head: () => ({
    meta: [
      { title: "تأكيد كود البريد — AHO" },
      { name: "description", content: "اكتب كود التحقق اللي وصلك على بريدك الإلكتروني لتأكيد حسابك الجديد في AHO." },
      { property: "og:title", content: "تأكيد كود البريد — AHO" },
      { property: "og:description", content: "اكتب كود التحقق اللي وصلك على بريدك الإلكتروني لتأكيد حسابك الجديد في AHO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VerifyPage,
  ssr: false,
  validateSearch: (s) => searchSchema.parse(s),
});

function VerifyPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const search = Route.useSearch();

  const [pending] = useState(() => getPendingAuth());
  const email = pending?.email || search.email;
  const validRegistration = pending?.purpose === "register" && Boolean(pending.email) && Boolean(pending.registration);
  const backTo = pending?.redirect ?? search.redirect;

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!validRegistration) nav({ to: "/login", search: { redirect: backTo }, replace: true });
  }, [validRegistration, backTo, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validRegistration) return;
    setError(null);
    setInfo(null);
    if (!/^\d{6}$/.test(code)) {
      setError("اكتب الكود المكوّن من 6 أرقام");
      return;
    }
    setLoading(true);
    try {
      const reg = pending?.registration;
      if (!reg) throw new Error("اكتب بياناتك مرة تانية لإكمال التسجيل");
      const result = await api<RegisterResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name: reg.name, email, phone: reg.phone, password: reg.password, code, client: "web" }),
      });
      const accessToken = result?.accessToken ?? result?.tokens?.accessToken;
      const refreshToken = result?.refreshToken ?? result?.tokens?.refreshToken;
      if (accessToken) setAuthTokens({ accessToken, refreshToken });
      if (result?.user) {
        await qc.cancelQueries({ queryKey: ["me"] });
        qc.setQueryData(["me"], result.user);
      }
      clearPendingAuth();
      await syncCartFromServer();
      nav({ href: resolveRedirect(backTo), replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "الكود غير صحيح");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!validRegistration) return;
    setError(null);
    setInfo(null);
    setResending(true);
    try {
      await requestRegisterCode(email);
      setInfo("بعتنا كود جديد على بريدك");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر إرسال الكود");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="pt-6 px-5 flex justify-center">
        <AhoLogo size={44} showText={false} />
      </header>

      <div className="mx-auto w-full max-w-md flex-1 px-5 pt-8">
        <form onSubmit={submit} className="bg-card rounded-3xl border border-border p-6 shadow-brand">
          <div className="flex justify-center mb-3">
            <div className="rounded-2xl bg-muted p-3">
              <MailCheck className="h-6 w-6 text-[var(--brand)]" />
            </div>
          </div>
          <h1 className="text-lg font-bold text-center">تأكيد البريد الإلكتروني</h1>
          <p className="mt-2 text-sm text-muted-foreground text-center">
            بعتنا كود من 6 أرقام على <span dir="ltr" className="font-semibold">{email}</span>
          </p>

          <input
            type="text"
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="______"
            value={code}
            disabled={loading}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="mt-6 w-full h-14 rounded-xl border border-input bg-background text-center text-2xl font-bold tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[var(--brand)] disabled:opacity-60"
          />

          {error && <p className="mt-3 text-sm text-destructive font-medium text-center">{error}</p>}
          {info && <p className="mt-3 text-sm text-[var(--brand)] font-medium text-center">{info}</p>}

          <button
            type="submit"
            disabled={loading || code.length !== 6}
            aria-busy={loading}
            className="mt-5 w-full h-12 rounded-xl bg-[var(--brand)] text-[var(--brand-foreground)] font-bold text-base shadow-brand hover:opacity-95 active:scale-[0.99] transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "جارٍ التأكيد..." : "تأكيد"}
          </button>

          <button
            type="button"
            onClick={resend}
            disabled={resending}
            className="mt-4 w-full text-center text-sm font-bold text-[var(--brand)] disabled:opacity-60"
          >
            {resending ? "جارٍ الإرسال..." : "مجاش الكود؟ ابعت تاني"}
          </button>

          <Link
            to="/login"
            search={{ redirect: backTo }}
            className="mt-3 block text-center text-sm font-semibold text-muted-foreground"
          >
            تغيير البريد الإلكتروني
          </Link>
        </form>
      </div>
    </div>
  );
}
