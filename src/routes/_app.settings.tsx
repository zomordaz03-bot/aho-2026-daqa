import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { prefsActions, usePrefs, type Lang, type ThemeMode } from "@/lib/prefs";
import { TERMS_URL } from "@/lib/legal";
import {
  Bell,
  ChevronLeft,
  FileText,
  Globe,
  Moon,
  ShieldCheck,
  Sun,
  Volume2,
  Laptop,
} from "lucide-react";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({
    meta: [
      { title: "الإعدادات — AHO" },
      {
        name: "description",
        content: "تحكم في المظهر واللغة والإشعارات وأصوات التطبيق داخل AHO.",
      },
      { property: "og:title", content: "الإعدادات — AHO" },
      { property: "og:description", content: "خصص تجربتك: وضع ليلي، لغة، وإشعارات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

const THEMES: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "فاتح", icon: Sun },
  { value: "dark", label: "داكن", icon: Moon },
  { value: "system", label: "النظام", icon: Laptop },
];

const LANGS: { value: Lang; label: string }[] = [
  { value: "ar", label: "العربية" },
  { value: "en", label: "English" },
];

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? "bg-brand-gradient" : "bg-muted"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-all ${
          checked ? "start-0.5" : "end-0.5"
        }`}
      />
    </button>
  );
}

function SettingsPage() {
  const prefs = usePrefs();

  return (
    <div className="pb-10">
      <PageHeader title="الإعدادات" subtitle="خصّص تجربتك في AHO" />

      <div className="space-y-4 px-5">
        <section className="rounded-3xl border border-border bg-card p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black">
            <Sun className="h-4 w-4 text-[var(--brand-accent)]" /> المظهر
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => {
              const Icon = t.icon;
              const active = prefs.theme === t.value;
              return (
                <button
                  key={t.value}
                  onClick={() => prefsActions.set({ theme: t.value })}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl py-3 text-xs font-black transition ${
                    active
                      ? "bg-brand-gradient text-white shadow-brand"
                      : "border border-border bg-background text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-black">
            <Globe className="h-4 w-4 text-[var(--brand)]" /> اللغة
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {LANGS.map((l) => (
              <button
                key={l.value}
                onClick={() => prefsActions.set({ lang: l.value })}
                className={`rounded-2xl py-2.5 text-xs font-black transition ${
                  prefs.lang === l.value
                    ? "bg-brand-gradient text-white shadow-brand"
                    : "border border-border bg-background text-foreground"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </section>

        <section className="divide-y divide-border rounded-3xl border border-border bg-card shadow-sm">
          <div className="flex items-center gap-3 p-4">
            <Bell className="h-4 w-4 text-[var(--brand)]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black">الإشعارات</p>
              <p className="text-[11px] font-semibold text-muted-foreground">
                تنبيهات حالة الطلب والعروض
              </p>
            </div>
            <Toggle
              label="الإشعارات"
              checked={prefs.notifications}
              onChange={(v) => prefsActions.set({ notifications: v })}
            />
          </div>
          <div className="flex items-center gap-3 p-4">
            <Volume2 className="h-4 w-4 text-[var(--brand-accent)]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black">أصوات التطبيق</p>
              <p className="text-[11px] font-semibold text-muted-foreground">
                صوت عند إضافة صنف أو تأكيد طلب
              </p>
            </div>
            <Toggle
              label="أصوات التطبيق"
              checked={prefs.sounds}
              onChange={(v) => prefsActions.set({ sounds: v })}
            />
          </div>
        </section>

        <section className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <Link to="/privacy" className="flex items-center gap-3 p-4">
            <ShieldCheck className="h-4 w-4 text-[var(--brand)]" />
            <span className="flex-1 text-sm font-black">سياسة الخصوصية</span>
            <ChevronLeft className="h-4 w-4 text-muted-foreground" />
          </Link>
          <a
            href={TERMS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-4"
          >
            <FileText className="h-4 w-4 text-[var(--brand-accent)]" />
            <span className="flex-1 text-sm font-black">الشروط والأحكام</span>
            <ChevronLeft className="h-4 w-4 text-muted-foreground" />
          </a>
        </section>
      </div>
    </div>
  );
}
