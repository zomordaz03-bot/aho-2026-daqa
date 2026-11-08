import { createFileRoute, Link } from "@tanstack/react-router";
import { AhoLogo } from "@/components/AhoLogo";
import { ArrowRight, MessageCircleQuestion, LifeBuoy } from "lucide-react";

export const Route = createFileRoute("/login-help")({
  component: LoginHelpPage,
  ssr: false,
  head: () => ({
    meta: [
      { title: "استعادة الدخول | AHO - All Home Orders" },
      {
        name: "description",
        content: "مش قادر تدخل حسابك في AHO؟ اعرف خطوات استعادة كلمة المرور أو تواصل مع الدعم.",
      },
      { property: "og:title", content: "استعادة الدخول | AHO" },
      {
        property: "og:description",
        content: "خطوات استعادة الدخول لحسابك في AHO والتواصل مع الدعم.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function LoginHelpPage() {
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
          الدخول بالإيميل اللي سجّلت بيه وكلمة المرور، مش برقم الموبايل. لو نسيت كلمة المرور،
          استخدم «نسيت كلمة المرور؟» من شاشة الدخول.
        </p>

        <div className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-brand">
          <p className="flex items-center gap-2 text-sm font-bold">
            <MessageCircleQuestion className="h-4 w-4 text-[var(--brand-accent)]" />
            جرّب الخطوات دي الأول
          </p>
          <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
            <li>• اتأكد إن الإيميل مكتوب صح ومن غير مسافات، وإنه نفس إيميل حسابك.</li>
            <li>• اتأكد إن كلمة المرور مكتوبة بنفس الحروف الكبيرة/الصغيرة.</li>
            <li>• لو نسيت كلمة المرور، اطلب كود استعادتها بالإيميل.</li>
            <li>• لو معندكش حساب، أنشئ حساب جديد بإيميلك.</li>
          </ul>

          <Link to="/forgot-password" className="mt-4 inline-block text-sm font-semibold text-primary">
            نسيت كلمة المرور؟
          </Link>

          <Link
            to="/register"
            className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-[var(--brand)] text-base font-bold text-[var(--brand-foreground)] shadow-brand transition hover:opacity-95 active:scale-[0.99]"
          >
            إنشاء حساب جديد
          </Link>
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-sm font-bold">
            <LifeBuoy className="h-4 w-4 text-[var(--brand)]" />
            محتاج مساعدة؟
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            لو استعادة كلمة المرور مش شغالة أو مش قادر توصل لإيميل حسابك، تواصل مع الدعم.
          </p>
          <Link to="/help" className="mt-3 inline-block text-sm font-semibold text-[var(--brand)]">
            صفحة المساعدة والدعم
          </Link>
          <br />
          <Link to="/login" className="mt-3 inline-block text-sm font-semibold text-muted-foreground">
            الرجوع لتسجيل الدخول
          </Link>
        </div>
      </main>
    </div>
  );
}
