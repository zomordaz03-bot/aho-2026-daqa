import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, ApiError, clearAuthTokens } from "@/lib/api";
import { APPLE_RETURN_URL, APPLE_SERVICE_ID, GOOGLE_WEB_CLIENT_ID, appleSignIn, exchangeSocialProof, loadAppleIdentity, loadGoogleIdentity, type SocialProof, type SocialProvider } from "@/lib/social-login";
import { passwordLogin } from "@/lib/password-login";
import loginLogo from "@/assets/aho-login-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { isSafeRedirect, peekRedirect } from "@/lib/redirect";
import { clearPendingAuth } from "@/lib/otp";
import { Loader2, Mail, ArrowRight, ArrowLeft, Lock, Eye, EyeOff, UserRound } from "lucide-react";
import { PHONE_LOGIN_ENABLED, identifierCopy, identifierError, normalizeEgyptMobile, parseLoginIdentifier } from "../../shared/login-identifier";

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
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsPhone, setNeedsPhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [googleReady, setGoogleReady] = useState(false);
  const [appleReady, setAppleReady] = useState(false);
  const googleButton = useRef<HTMLDivElement>(null);
  const socialBusy = useRef(false);
  const appleChallenge = useRef<{ state: string; nonce: string; hashed: string } | null>(null);
  const copy = identifierCopy();
  const FieldIcon = PHONE_LOGIN_ENABLED ? UserRound : Mail;

  const enterApp = useCallback(() => {
    clearPendingAuth();
    window.location.replace(backTo || "/home");
  }, [backTo]);

  const finishSocial = useCallback(async (provider: SocialProvider, proof: SocialProof) => {
    if (socialBusy.current) return;
    socialBusy.current = true;
    setLoading(true);
    setError(null);
    try {
      const result = await exchangeSocialProof(provider, proof);
      clearPendingAuth();
      if (result.needsPhone) setNeedsPhone(true);
      else enterApp();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تسجيل الدخول");
    } finally { socialBusy.current = false; setLoading(false); }
  }, [enterApp]);

  useEffect(() => {
    let active = true;
    if (!needsPhone) void loadGoogleIdentity().then((sdk) => {
      if (!active || !googleButton.current) return;
      sdk.initialize({ client_id: GOOGLE_WEB_CLIENT_ID, auto_select: false, callback: (response) => {
        if (active) void finishSocial("google", { idToken: response.credential });
      } });
      sdk.renderButton(googleButton.current, { theme: "filled_black", size: "large", text: "signin_with", shape: "pill", width: Math.min(400, googleButton.current.clientWidth), locale: "ar" });
      setGoogleReady(true);
    }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "تعذر تحميل جوجل."); });
    return () => { active = false; };
  }, [finishSocial, needsPhone]);

  useEffect(() => {
    if (!APPLE_SERVICE_ID || !APPLE_RETURN_URL) return;
    let active = true;
    const nonce = crypto.randomUUID();
    const state = crypto.randomUUID();
    void Promise.all([loadAppleIdentity(), crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce))]).then(([, digest]) => {
      if (!active) return;
      appleChallenge.current = { nonce, state, hashed: Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("") };
      setAppleReady(true);
    }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "تعذر تحميل Apple."); });
    return () => { active = false; };
  }, []);

  const runApple = () => {
    const challenge = appleChallenge.current;
    if (!challenge || loading) return;
    setLoading(true);
    setError(null);
    // The SDK opens its sheet synchronously during this customer click.
    void appleSignIn(challenge.state, challenge.nonce, challenge.hashed).then((proof) => finishSocial("apple", proof)).catch((e: unknown) => {
      if ((e as { error?: string })?.error !== "popup_closed_by_user") setError(e instanceof Error ? e.message : "تعذر الدخول مع Apple. حاول تاني.");
    }).finally(() => setLoading(false));
  };

  const savePhone = useMutation({
    mutationFn: async () => {
      const normalized = normalizeEgyptMobile(phone);
      if (!normalized) throw new Error("اكتب رقم موبايل مصري صحيح (01xxxxxxxxx).");
      await api("/auth/me", { method: "PATCH", body: JSON.stringify({ phone: normalized }) });
    },
    onSuccess: enterApp,
    onError: (e) => setError(e.message),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // Email, or an Egyptian mobile once U75 is live (shared rule with the app).
    const id = parseLoginIdentifier(identifier);
    if (!id) {
      setError(identifierError());
      return;
    }
    if (password.length < 6) {
      setError("كلمة المرور لازم تكون 6 حروف أو أرقام على الأقل");
      return;
    }
    setLoading(true);
    try {
      await passwordLogin(id, password);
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
    <div className="login-reference login-reference-new">
      <header className="login-reference-header">
        <div className="login-reference-ring" aria-hidden="true" />
        <div className="login-reference-ring login-reference-ring-inner" aria-hidden="true" />
        <Button asChild variant="ghost" size="icon" className="login-reference-back">
          <Link to="/home" aria-label="رجوع"><ArrowRight /></Link>
        </Button>
        <div className="mx-auto max-w-md text-center">
          <div className="login-reference-logo"><img src={loginLogo.url} alt="AHO — All Home Orders" width={236} height={140} fetchPriority="high" /></div>
          <p className="login-reference-slogan">دايما جمبك.. دايما في خدمتك</p>
          <div className="mx-auto mt-2 h-[3px] w-12 bg-brand-accent" />
        </div>
      </header>
      <main className="login-reference-body">
        {needsPhone ? <form onSubmit={(e) => { e.preventDefault(); setError(null); savePhone.mutate(); }}>
          <h1 className="login-reference-title">أكمل رقم موبايلك</h1>
          <p className="login-reference-subtitle">محتاجين رقمك علشان المتجر والكابتن يقدروا يكلموك بخصوص طلبك.</p>
          <label className="block"><span className="login-reference-label">رقم الموبايل</span>
            <input className="login-reference-input mt-2" dir="ltr" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={savePhone.isPending} placeholder="01xxxxxxxxx" />
          </label>
          {error && <p role="alert" className="text-destructive mt-3">{error}</p>}
          <Button type="submit" className="login-reference-submit mt-4" disabled={savePhone.isPending}>حفظ والمتابعة</Button>
          <Button type="button" variant="link" className="login-reference-help" disabled={savePhone.isPending} onClick={() => { clearAuthTokens(); window.location.reload(); }}>مش حسابي؟ تسجيل الخروج</Button>
        </form> :
        <form onSubmit={submit}>
          <h1 className="login-reference-title">تسجيل الدخول</h1>
          <p className="login-reference-subtitle">{copy.subtitle}</p>
          <label className="block">
            <span className="login-reference-label">{copy.label}</span>
            <div className="mt-1.5 relative">
              <FieldIcon className="login-reference-field-icon" />
              <input
                type={PHONE_LOGIN_ENABLED ? "text" : "email"}
                dir="ltr"
                inputMode={PHONE_LOGIN_ENABLED ? "text" : "email"}
                autoComplete={PHONE_LOGIN_ENABLED ? "username" : "email"}
                autoCapitalize="none"
                spellCheck={false}
                placeholder={copy.placeholder}
                value={identifier}
                disabled={loading}
                onChange={(e) => setIdentifier(e.target.value)}
                className="login-reference-input"
              />
            </div>
          </label>

          <label className="login-reference-password block">
            <span className="login-reference-label">كلمة المرور</span>
            <div className="mt-1.5 relative">
              <Lock className="login-reference-field-icon" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                disabled={loading}
                onChange={(e) => setPassword(e.target.value)}
                className="login-reference-input login-reference-secret"
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="login-reference-eye absolute left-3 top-1/2 -translate-y-1/2"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </label>

          <Button asChild variant="link" className="login-reference-forgot">
            <Link to="/forgot-password">نسيت كلمة المرور؟</Link>
          </Button>

          {error && <p role="alert" className="mt-3 text-sm text-destructive font-medium">{error}</p>}

          <Button
            type="submit"
            disabled={loading || !identifier.trim() || !password}
            aria-busy={loading}
            className="login-reference-submit"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
            {!loading && <ArrowLeft className="size-5" />}
          </Button>
          <div className="login-reference-social" role="group" aria-label="طرق الدخول الأخرى">
            <p className="login-reference-divider">أو</p>
            <div className="login-reference-social-row">
              {!googleReady && <Button type="button" variant="outline" disabled className="login-reference-google"><Loader2 className="size-4 animate-spin" />تحميل الدخول بجوجل...</Button>}
              <div ref={googleButton} className="login-reference-google-sdk" aria-label="الدخول بجوجل" style={{ pointerEvents: loading ? "none" : undefined }} />
              <Button type="button" variant="outline" disabled={!appleReady || loading} onClick={runApple} className="login-reference-apple">الدخول مع Apple</Button>
            </div>
            {!APPLE_SERVICE_ID || !APPLE_RETURN_URL ? <p className="login-reference-social-note">دخول Apple في انتظار إعدادات الموقع.</p> : null}
          </div>
          <div className="login-reference-register">
            <p className="login-reference-divider">معندكش حساب؟</p>
            <Button asChild variant="outline" className="login-reference-create">
              <Link to="/register" search={{ redirect: backTo }}>إنشاء حساب جديد</Link>
            </Button>
          </div>
          <Button asChild variant="link" className="login-reference-help">
            <Link to="/login-help">مش عارف تدخل؟ اضغط هنا</Link>
          </Button>
        </form>}
      </main>
    </div>
  );
}
