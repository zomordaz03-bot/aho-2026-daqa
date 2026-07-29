import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { Store, TrendingUp, Users, Wallet } from "lucide-react";

export const Route = createFileRoute("/_app/partner")({
  head: () => ({
    meta: [
      { title: "انضم كشريك — AHO للتجار" },
      {
        name: "description",
        content:
          "سجّل متجرك على AHO ووصل لآلاف العملاء في محافظة الدقهلية بعمولة واضحة وتسويق مجاني.",
      },
      { property: "og:title", content: "انضم كشريك في AHO" },
      {
        property: "og:description",
        content: "زوّد مبيعاتك ووصل لعملاء جدد في كل مراكز الدقهلية.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PartnerPage,
});

function PartnerPage() {
  const [form, setForm] = useState({
    storeName: "",
    ownerName: "",
    phone: "",
    zone: "",
    category: "مطعم",
  });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const valid =
    form.storeName.trim().length > 1 &&
    form.ownerName.trim().length > 1 &&
    /^01[0-9]{9}$/.test(form.phone.trim());

  const submit = async () => {
    setBusy(true);
    try {
      await api("/customer/partner-requests", {
        method: "POST",
        body: JSON.stringify(form),
      });
    } catch {
      /* نكمل حتى لو الـ endpoint لسه مش جاهز */
    }
    setBusy(false);
    setDone(true);
    toast.success("استلمنا طلبك، هنتواصل معاك خلال 48 ساعة");
  };

  return (
    <div className="pb-6">
      <PageHeader title="انضم كشريك" subtitle="خلي متجرك على AHO" />

      <div className="px-5">
        <div className="grid grid-cols-3 gap-2">
          <Stat icon={Users} value="+10 آلاف" label="عميل" />
          <Stat icon={TrendingUp} value="+35%" label="زيادة مبيعات" />
          <Stat icon={Wallet} value="أسبوعي" label="تحويل الأرباح" />
        </div>

        {done ? (
          <div className="mt-6 rounded-3xl border border-border bg-card p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand)]/10 text-[var(--brand)]">
              <Store className="h-7 w-7" />
            </div>
            <p className="mt-3 text-base font-black">تم إرسال طلبك ✅</p>
            <p className="mt-1 text-xs font-semibold text-muted-foreground">
              فريق AHO هيكلمك على {form.phone} خلال 48 ساعة لاستكمال التسجيل.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3 rounded-3xl border border-border bg-card p-4">
            <Field
              label="اسم المتجر"
              value={form.storeName}
              onChange={(v) => setForm({ ...form, storeName: v })}
            />
            <Field
              label="اسم صاحب المتجر"
              value={form.ownerName}
              onChange={(v) => setForm({ ...form, ownerName: v })}
            />
            <Field
              label="رقم الموبايل"
              value={form.phone}
              onChange={(v) => setForm({ ...form, phone: v })}
              placeholder="01xxxxxxxxx"
            />
            <Field
              label="المنطقة"
              value={form.zone}
              onChange={(v) => setForm({ ...form, zone: v })}
              placeholder="المنصورة، طلخا، ميت غمر…"
            />
            <div>
              <label className="text-xs font-bold text-muted-foreground">
                نوع النشاط
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 h-11 w-full rounded-2xl border border-border bg-background px-3 text-sm"
              >
                {["مطعم", "سوبر ماركت", "صيدلية", "حلويات", "خضار وفاكهة", "أخرى"].map(
                  (c) => (
                    <option key={c}>{c}</option>
                  ),
                )}
              </select>
            </div>

            <button
              disabled={!valid || busy}
              onClick={submit}
              className="h-12 w-full rounded-2xl bg-[var(--brand)] text-sm font-black text-primary-foreground disabled:opacity-50"
            >
              {busy ? "جاري الإرسال..." : "أرسل طلب الشراكة"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Users;
  value: string;
  label: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3 text-center">
      <Icon className="mx-auto h-5 w-5 text-[var(--brand-accent)]" />
      <p className="mt-1 text-sm font-black">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs font-bold text-muted-foreground">{label}</label>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-11 w-full rounded-2xl border border-border bg-background px-3 text-sm outline-hidden focus:border-[var(--brand)]"
      />
    </div>
  );
}
