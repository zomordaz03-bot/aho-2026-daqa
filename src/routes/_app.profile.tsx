import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, clearAuthTokens } from "@/lib/api";
import { cartActions } from "@/lib/cart";
import { useMe } from "@/lib/auth";

import type { Zone, Address } from "@/lib/types";
import { resolveZones } from "@/lib/zones";
import {
  PLUS_QUERY_KEY,
  formatPlusDate,
  isPlusActive,
  plusApi,
  plusStatusLabel,
} from "@/lib/plus";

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
  Bell,
  Crown,
  ShieldCheck,
  FileText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/profile")({
  head: () => ({
    meta: [
      { title: "حسابي — AHO" },
      {
        name: "description",
        content: "إدارة بياناتك وعناوين التوصيل والمحفظة والإعدادات داخل تطبيق AHO.",
      },
      { property: "og:title", content: "حسابي — AHO" },
      {
        property: "og:description",
        content: "إدارة بياناتك وعناوين التوصيل والمحفظة والإعدادات داخل تطبيق AHO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: me } = useMe();

  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);

  const deleteAddress = useMutation({
    mutationFn: (id: string) => api(`/customer/addresses/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  const setDefault = useMutation({
    mutationFn: (id: string) => api(`/customer/addresses/${id}/default`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });

  const plus = useQuery({
    queryKey: PLUS_QUERY_KEY,
    queryFn: async () => {
      try {
        return await plusApi.get();
      } catch {
        return null;
      }
    },
    staleTime: 15_000,
  });
  const plusActive = isPlusActive(plus.data);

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
            <h1 className="text-xl font-extrabold text-foreground">{me?.name || "أهلاً بيك"}</h1>
            <p className="mt-0.5 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
              <span>🇪🇬</span>
              <span>الدقهلية، مصر</span>
            </p>
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--brand)]/10 text-xl font-extrabold text-[var(--brand)]">
            {initial}
          </div>
        </div>
      </header>

      {/* Name edit */}
      {editName && (
        <EditNameSheet currentName={me?.name || ""} onClose={() => setEditName(false)} />
      )}

      {/* Menu list */}
      <section className="mt-3 bg-card">
        <MenuRow to="/notifications" icon={Bell} label="الإشعارات" />
        <MenuRow
          to="/aho-plus"
          icon={Crown}
          label="AHO Plus"
          {...(plusActive
            ? {
                trailing: `${plusStatusLabel(plus.data)} · حتى ${formatPlusDate(
                  plus.data?.currentPeriodEnd,
                )}`,
              }
            : { badge: "جديد" })}
        />
        <MenuRow to="/rewards" icon={Gift} label="مكافآت AHO" trailing="نقاطك" />

        <MenuRow to="/orders" icon={ClipboardList} label="طلباتي السابقة" />
        <MenuRow to="/coupons" icon={Ticket} label="القسائم والكوبونات" />
        <MenuRow to="/wallet" icon={Wallet} label="AHO Pay" badge="جديد" />
        <MenuRow to="/activity" icon={ClipboardList} label="سجل المعاملات" />

        <MenuRow to="/settings" icon={Settings} label="الإعدادات" />
        <MenuRow to="/help" icon={HelpCircle} label="احصل على المساعدة" />
        <MenuRow to="/about" icon={Info} label="حول التطبيق" />
        <MenuRow to="/partner" icon={Store} label="انضم كشريك" />
        <MenuRow to="/privacy" icon={ShieldCheck} label="سياسة الخصوصية" />
        <MenuRow to="/terms" icon={FileText} label="الشروط والأحكام" />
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
                    {zoneName && <p className="text-xs text-muted-foreground mt-0.5">{zoneName}</p>}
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

        {showAdd && <AddAddressForm onDone={() => setShowAdd(false)} />}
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

function EditNameSheet({ currentName, onClose }: { currentName: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(currentName);
  const [error, setError] = useState<string | null>(null);

  const trimmed = name.trim();
  const invalid =
    trimmed.length === 0
      ? "الاسم مطلوب"
      : trimmed.length < 2
        ? "الاسم قصير أوي"
        : trimmed.length > 60
          ? "الاسم طويل أوي (60 حرف كحد أقصى)"
          : null;

  const save = useMutation({
    mutationFn: async (n: string) => {
      await api("/customer/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: n }),
      });
      return n;
    },
    onSuccess: (n) => {
      // تحديث فوري للواجهة
      qc.setQueryData(["me"], (old: unknown) =>
        old && typeof old === "object" ? { ...(old as object), name: n } : old,
      );
      qc.invalidateQueries({ queryKey: ["me"] });
      toast.success("تم حفظ الاسم بنجاح");
      onClose();
    },
    onError: () => setError("مقدرناش نحفظ الاسم، جرّب تاني"),
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:rounded-3xl"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-muted sm:hidden" />
        <h3 className="text-lg font-extrabold text-foreground">تعديل الاسم</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          الاسم ده هيظهر في طلباتك وفي التواصل مع الكابتن
        </p>

        <label className="mt-4 block text-xs font-bold text-muted-foreground">الاسم بالكامل</label>
        <input
          value={name}
          autoFocus
          maxLength={60}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !invalid && !save.isPending) save.mutate(trimmed);
          }}
          className="mt-2 h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40"
          placeholder="اكتب اسمك"
        />
        {(error || (name.length > 0 && invalid)) && (
          <p className="mt-2 text-xs font-semibold text-destructive">{error || invalid}</p>
        )}

        <div className="mt-5 flex gap-2">
          <button
            onClick={onClose}
            className="h-12 flex-1 rounded-2xl border border-border bg-background text-sm font-bold text-foreground"
          >
            إلغاء
          </button>
          <button
            onClick={() => save.mutate(trimmed)}
            disabled={!!invalid || trimmed === currentName || save.isPending}
            className="h-12 flex-1 rounded-2xl bg-[var(--brand)] text-sm font-bold text-primary-foreground disabled:opacity-50"
          >
            {save.isPending ? "جاري الحفظ..." : "حفظ التغييرات"}
          </button>
        </div>
      </div>
    </div>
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
      await api("/customer/account", { method: "DELETE" });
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
            <p className="mt-4 text-base font-black text-foreground">متأكد إنك عايز تحذف حسابك؟</p>
            <p className="mt-1 text-xs font-semibold leading-relaxed text-muted-foreground">
              هيتم حذف بياناتك وعناوينك وسلة مشترياتك نهائيًا، والخطوة دي مش ممكن التراجع عنها.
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

            {error && <p className="mt-2 text-xs font-bold text-destructive">{error}</p>}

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
    queryFn: async () => resolveZones(await api<unknown>("/customer/zones")),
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
        {(zonesQ.data ?? []).map((z: Zone) => (
          <option key={z._id} value={z._id}>
            {z.nameAr}
          </option>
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
      {create.isError && <p className="text-xs text-destructive">تعذر حفظ العنوان</p>}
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
