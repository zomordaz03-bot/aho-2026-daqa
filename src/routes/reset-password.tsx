import { createFileRoute, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { AhoLogo } from "@/components/AhoLogo";

const searchSchema = z.object({
  token: fallback(z.string(), "").default(""),
  email: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "تغيير كلمة المرور — AHO" },
      { name: "description", content: "اكتب كلمة مرور جديدة لحسابك في AHO وارجع سجّل دخولك." },
      { property: "og:title", content: "تغيير كلمة المرور — AHO" },
      { property: "og:description", content: "اكتب كلمة مرور جديدة لحسابك في AHO وارجع سجّل دخولك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: zodValidator(searchSchema),
  ssr: false,
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token, email } = Route.useSearch();
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pass.length < 8) return setError("كلمة المرور 8 حروف على الأقل");
    if (pass !== pass2) return setError("كلمتين المرور مش متطابقين");
    setBusy(true);
    setError(null);
    try {
      await api("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, email: email || undefined, newPassword: pass }),
      });
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 404
          ? "الخدمة دي بتتفعّل حاليًا — حاول بعد شوية."
          : err instanceof Error
            ? err.message
            : "اللينك انتهى أو مش صحيح — اطلب لينك جديد من التطبيق.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-primary flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-card text-card-foreground p-6 shadow-xl space-y-4">
        <div className="flex justify-center"><AhoLogo /></div>
        {!token ? (
          <p className="text-center text-destructive">اللينك مش كامل — افتح اللينك اللي وصلك على البريد تاني، أو اطلب لينك جديد من التطبيق.</p>
        ) : done ? (
          <div className="text-center space-y-3">
            <h1 className="text-xl font-extrabold">تم تغيير كلمة المرور ✓</h1>
            <p className="text-muted-foreground">ارجع للتطبيق وسجّل دخولك بكلمة المرور الجديدة.</p>
            <Link to="/login" className="inline-block rounded-xl bg-accent text-accent-foreground px-5 py-2 font-bold">تسجيل الدخول</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <h1 className="text-xl font-extrabold">اكتب كلمة مرور جديدة</h1>
            {email && <p className="text-sm text-muted-foreground">للحساب: {email}</p>}
            <div className="relative">
              <input type={show ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="كلمة المرور الجديدة" className="w-full rounded-xl border border-input bg-background px-4 py-3" />
              <button type="button" onClick={() => setShow(!show)} className="absolute left-3 top-3 text-muted-foreground" aria-label="إظهار">
                {show ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <input type={show ? "text" : "password"} value={pass2} onChange={(e) => setPass2(e.target.value)} placeholder="أكّد كلمة المرور" className="w-full rounded-xl border border-input bg-background px-4 py-3" />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-accent text-accent-foreground py-3 font-bold flex justify-center">
              {busy ? <Loader2 className="animate-spin" /> : "غيّر كلمة المرور"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
