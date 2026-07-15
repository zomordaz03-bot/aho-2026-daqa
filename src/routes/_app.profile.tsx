import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMe, useLogout } from "@/lib/auth";
import type { Zone, Address } from "@/lib/types";
import { User, MapPin, Plus, LogOut, Phone, Trash2, Check } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_app/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { data: me } = useMe();
  const logout = useLogout();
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

  return (
    <div>
      <header className="bg-brand-gradient text-white px-5 pt-6 pb-8 rounded-b-3xl">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
            <User className="h-8 w-8" />
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-bold">{me?.name || "أهلاً بك"}</h1>
            <p className="text-sm text-white/85 flex items-center gap-1 mt-1">
              <Phone className="h-3 w-3" />
              {me?.phone}
            </p>
          </div>
        </div>
      </header>

      {/* Name */}
      <section className="px-5 mt-4">
        <div className="bg-card rounded-2xl border border-border p-4">
          <label className="text-xs font-bold text-muted-foreground">الاسم</label>
          <div className="mt-2 flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 h-10 rounded-xl bg-background border border-border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40"
              placeholder="اكتب اسمك"
            />
            <button
              onClick={() => updateProfile.mutate(name)}
              disabled={!name || name === me?.name || updateProfile.isPending}
              className="h-10 px-4 rounded-xl bg-[var(--brand)] text-white text-sm font-bold disabled:opacity-50"
            >
              حفظ
            </button>
          </div>
        </div>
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

      <section className="px-5 mt-6 mb-4">
        <button
          onClick={() => logout.mutate()}
          className="w-full h-12 rounded-2xl border border-destructive/30 text-destructive font-bold flex items-center justify-center gap-2 bg-card"
        >
          <LogOut className="h-4 w-4" />
          تسجيل الخروج
        </button>
      </section>
    </div>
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
