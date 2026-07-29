import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, clearAuthTokens } from "@/lib/api";
import { cartActions } from "@/lib/cart";
import { useMe } from "@/lib/auth";


import type { Zone, Address } from "@/lib/types";
import {
  MapPin,
  Plus,
  LogOut,
  Trash2,
  Check,
  Settings,
  Gift,
  ClipboardList,
  Ticket,
  Wallet,
  HelpCircle,
  Info,
  Store,
  ChevronLeft,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_app/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { data: me } = useMe();
  
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState(me?.name || "");

  const updateProfile = useMutation({
    mutationFn: (n: string) =>
      api("/customer/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: n }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  const deleteAddress = useMutation({
    mutationFn: (id: string) =>
      api(`/customer/addresses/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  const setDefault = useMutation({
    mutationFn: (id: string) =>
      api(`/customer/addresses/${id}/default`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  const [editName, setEditName] = useState(false);
  const initial = (me?.name || "A").trim().charAt(0).toUpperCase();

  return (
    <div className="pb-4">
      {/* Header */}
      <header className="bg-card px-5 pt-6 pb-5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setEditName((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
            aria-label="تعديل الحساب"
          >
            <Settings className="h-5 w-5" />
          </button>

          <div className="flex-1 text-center">
            <h1 className="text-xl font-extrabold text-foreground">
              {me?.name || "أهلاً بيك"}
            </h1>
            <p className="mt-0.5 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
              <span>🇪🇬</span>
              <span>الدقهلية، مصر</span>
            </p>
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--brand)]/10 text-xl font-extrabold text-[var(--brand)]">
            {initial}
          </div>
        </div>

        {/* Promo banner */}
        <div className="mt-5 overflow-hidden rounded-2xl bg-brand-gradient p-4 text-primary-foreground shadow-brand">
          <div className="flex items-center gap-3">
            <div className="flex-1 text-right">
              <h2 className="text-base font-extrabold">توصيل بلا حدود مع AHO Plus</h2>
              <p className="mt-1 text-xs leading-relaxed text-primary-foreground/85">
                شهر مجاني + خصم 15% على كل طلباتك من متاجر الدقهلية
              </p>
              <Link
                to="/wallet"
                className="mt-2 inline-block border-b border-primary-foreground/70 text-sm font-bold"
              >
                جرّب مجانًا
              </Link>
            </div>
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-background/20 text-3xl backdrop-blur-sm">
              🚀
            </div>
          </div>
        </div>
      </header>

      {/* Name edit */}
      {editName && (
        <section className="mt-3 px-5">
          <div className="rounded-2xl border border-border bg-card p-4">
            <label className="text-xs font-bold text-muted-foreground">الاسم</label>
            <div className="mt-2 flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40"
                placeholder="اكتب اسمك"
              />
              <button
                onClick={() => updateProfile.mutate(name)}
                disabled={!name || name === me?.name || updateProfile.isPending}
                className="h-10 rounded-xl bg-[var(--brand)] px-4 text-sm font-bold text-primary-foreground disabled:opacity-50"
              >
                حفظ
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Menu list */}
      <section className="mt-3 bg-card">
        <MenuRow to="/wallet" icon={Gift} label="مكافآت AHO" trailing="نقاطك" />
        <MenuRow to="/orders" icon={ClipboardList} label="طلباتي السابقة" />
        <MenuRow to="/cart" icon={Ticket} label="القسائم والكوبونات" />
        <MenuRow to="/wallet" icon={Wallet} label="AHO Pay" badge="جديد" />
        <MenuRow to="/login-help" icon={HelpCircle} label="احصل على المساعدة" />
        <MenuRow to="/install" icon={Info} label="حول التطبيق" />
        <MenuRow to="/onboarding" icon={Store} label="انضم كشريك" />
      </section>


      {/* Addresses */}
      <section className="px-5 mt-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[var(--brand-accent)]" />
            عناويني
          </h2>
          <button
            onClick={() => setShowAdd(true)}
            className="text-xs text-[var(--brand)] font-bold flex items-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            إضافة
          </button>
        </div>

        {(!me?.addresses || me.addresses.length === 0) && !showAdd && (
          <div className="p-6 rounded-2xl border-2 border-dashed border-border text-center">
            <p className="text-sm text-muted-foreground">لا توجد عناوين محفوظة</p>
          </div>
        )}

        <div className="space-y-2">
          {me?.addresses?.map((a) => {
            const zoneName = typeof a.zoneId === "object" ? (a.zoneId as Zone).nameAr : "";
            return (
              <div key={a._id} className="bg-card border border-border rounded-2xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{a.label || "عنوان"}</span>
                      {a.isDefault && (
                        <span className="text-[10px] bg-[var(--brand)]/10 text-[var(--brand)] px-2 py-0.5 rounded-full font-bold">
                          افتراضي
                        </span>
                      )}
                    </div>
                    {zoneName && (
                      <p className="text-xs text-muted-foreground mt-0.5">{zoneName}</p>
                    )}
                    <p className="text-sm mt-1">{a.line1}</p>
                    {a.line2 && <p className="text-xs text-muted-foreground">{a.line2}</p>}
                  </div>
                  <div className="flex flex-col gap-1">
                    {!a.isDefault && (
                      <button
                        onClick={() => setDefault.mutate(a._id)}
                        className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center text-[var(--brand)]"
                        title="اجعله افتراضياً"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteAddress.mutate(a._id)}
                      className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {showAdd && (
          <AddAddressForm onDone={() => setShowAdd(false)} />
        )}
      </section>

      <section className="px-5 mt-6 mb-4 space-y-3">
        <Link
          to="/logout"
          className="w-full h-12 rounded-2xl border border-destructive/30 text-destructive font-bold flex items-center justify-center gap-2 bg-card"
        >
          <LogOut className="h-4 w-4" />
          تسجيل الخروج
        </Link>

        <DeleteAccountSection />
      </section>

    </div>
  );
}

function MenuRow({
  to,
  icon: Icon,
  label,
  trailing,
  badge,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  trailing?: string;
  badge?: string;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 border-b border-border/60 px-5 py-4 transition-colors last:border-b-0 active:bg-muted/60"
    >
      <Icon className="h-5 w-5 shrink-0 text-[var(--brand)]" />
      <span className="flex-1 text-[15px] font-semibold text-foreground">{label}</span>
      {badge && (
        <span className="rounded-full bg-[var(--brand-accent)]/15 px-2 py-0.5 text-[10px] font-extrabold text-[var(--brand-accent)]">
          {badge}
        </span>
      )}
      {trailing && <span className="text-xs text-muted-foreground">{trailing}</span>}
      <ChevronLeft className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}

function DeleteAccountSection() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await api("/customer/profile", { method: "DELETE" });
      try {
        cartActions.clear();
      } catch {
        /* ignore */
      }
      clearAuthTokens();
      window.location.replace("/login");
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : "تعذّر حذف الحساب دلوقتي، حاول تاني بعد شوية.",
      );
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setConfirm("");
          setError("");
          setOpen(true);
        }}
        className="w-full h-12 rounded-2xl bg-destructive/10 text-destructive font-bold flex items-center justify-center gap-2"
      >
        <Trash2 className="h-4 w-4" />
        حذف الحساب نهائيًا
      </button>

      {open && (
        <div className="fixed inset-0 z-101 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-sm rounded-3xl bg-card p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
              <Trash2 className="h-7 w-7 text-destructive" />
            </div>
            <p className="mt-4 text-base font-black text-foreground">
              متأكد إنك عايز تحذف حسابك؟
            </p>
            <p className="mt-1 text-xs font-semibold leading-relaxed text-muted-foreground">
              هيتم حذف بياناتك وعناوينك وسلة مشترياتك نهائيًا، والخطوة دي مش
              ممكن التراجع عنها.
            </p>

            <p className="mt-4 text-start text-xs font-bold text-muted-foreground">
              اكتب كلمة <span className="text-destructive">حذف</span> للتأكيد
            </p>
            <input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="حذف"
              className="mt-1 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm font-bold outline-hidden focus:border-destructive"
            />

            {error && (
              <p className="mt-2 text-xs font-bold text-destructive">{error}</p>
            )}

            <button
              type="button"
              disabled={busy || confirm.trim() !== "حذف"}
              onClick={remove}
              className="mt-4 w-full rounded-2xl bg-destructive py-3.5 text-sm font-black text-white transition active:scale-[0.98] disabled:opacity-50"
            >
              {busy ? "جارٍ الحذف..." : "تأكيد الحذف"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setOpen(false)}
              className="mt-2 w-full rounded-2xl bg-muted py-3.5 text-sm font-black text-muted-foreground"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}
    </>
  );
}


function AddAddressForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const zonesQ = useQuery({
    queryKey: ["zones"],
    queryFn: () => api<Zone[]>("/customer/zones"),
  });
  const [form, setForm] = useState({
    label: "المنزل",
    line1: "",
    line2: "",
    zoneId: "",
  });

  const create = useMutation({
    mutationFn: () =>
      api<Address>("/customer/addresses", {
        method: "POST",
        body: JSON.stringify(form),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["me"] });
      onDone();
    },
  });

  return (
    <div className="mt-3 bg-card border border-[var(--brand)]/30 rounded-2xl p-4 space-y-3">
      <input
        placeholder="مسمى العنوان (المنزل، العمل)"
        value={form.label}
        onChange={(e) => setForm({ ...form, label: e.target.value })}
        className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background"
      />
      <select
        value={form.zoneId}
        onChange={(e) => setForm({ ...form, zoneId: e.target.value })}
        className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background"
      >
        <option value="">اختر المنطقة</option>
        {zonesQ.data?.map((z) => (
          <option key={z._id} value={z._id}>{z.nameAr}</option>
        ))}
      </select>
      <input
        placeholder="العنوان بالتفصيل"
        value={form.line1}
        onChange={(e) => setForm({ ...form, line1: e.target.value })}
        className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background"
      />
      <input
        placeholder="علامة مميزة (اختياري)"
        value={form.line2}
        onChange={(e) => setForm({ ...form, line2: e.target.value })}
        className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background"
      />
      {create.isError && (
        <p className="text-xs text-destructive">تعذر حفظ العنوان</p>
      )}
      <div className="flex gap-2">
        <button
          onClick={onDone}
          className="flex-1 h-10 rounded-xl border border-border text-sm font-bold"
        >
          إلغاء
        </button>
        <button
          onClick={() => create.mutate()}
          disabled={!form.line1 || !form.zoneId || create.isPending}
          className="flex-1 h-10 rounded-xl bg-[var(--brand)] text-white text-sm font-bold disabled:opacity-50"
        >
          {create.isPending ? "جاري الحفظ..." : "حفظ العنوان"}
        </button>
      </div>
    </div>
  );
}
