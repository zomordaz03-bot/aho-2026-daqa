import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Trash2, Upload, Eye, EyeOff, ArrowUp, ArrowDown } from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "لوحة محتوى التطبيق — AHO" },
      { name: "description", content: "إدارة صور اكتشف، إعلانات الفتح، المتاجر المميزة وعروض الفلاش في تطبيق أهوه." },
      { property: "og:title", content: "لوحة محتوى التطبيق — AHO" },
      { property: "og:description", content: "إدارة محتوى الصفحة الرئيسية في تطبيق أهوه بدون تحديث." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Section = "discover" | "launch_ad" | "featured_store" | "flash_deal";
const SECTIONS: { key: Section; label: string; hint: string }[] = [
  { key: "launch_ad", label: "إعلانات فتح التطبيق", hint: "صور بتظهر أول ما العميل يفتح التطبيق (طولية 9:16)." },
  { key: "discover", label: "صور الصفحة الرئيسية", hint: "الصور الطولية اللي تحت البانر في الرئيسية." },
  { key: "featured_store", label: "المتاجر المميزة", hint: "اكتب رقم المتجر (ID) واسمه — بيظهروا بالترتيب ده." },
  { key: "flash_deal", label: "عروض الفلاش", hint: "منتج + متجر + السعر قبل وبعد + وقت انتهاء العرض." },
];

type Row = {
  id: string; section: Section; title: string; image_url: string | null; store_id: string | null; store_name: string | null;
  price_piasters: number | null; old_price_piasters: number | null; sort_order: number; active: boolean; ends_at: string | null;
};

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    supabase.rpc("has_role", { _user_id: session.user.id, _role: "admin" }).then(({ data }) => setIsAdmin(!!data));
  }, [session]);

  if (!ready) return <Center><Loader2 className="animate-spin" /></Center>;
  if (!session) return <Login />;
  if (isAdmin === null) return <Center><Loader2 className="animate-spin" /></Center>;
  if (!isAdmin)
    return (
      <Center>
        <p className="text-foreground">الحساب ده ({session.user.email}) مش عنده صلاحية إدارة.</p>
        <Button variant="outline" onClick={() => supabase.auth.signOut()}>خروج</Button>
      </Center>
    );
  return <Dashboard email={session.user.email ?? ""} />;
}

function Center({ children }: { children: React.ReactNode }) {
  return <div dir="rtl" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6">{children}</div>;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (mode === "up") setMsg("اتبعتلك إيميل تأكيد — أكّده وبعدين ادخل.");
  };
  return (
    <Center>
      <form onSubmit={submit} className="w-full max-w-sm space-y-3 rounded-2xl border border-border bg-card p-6">
        <h1 className="text-xl font-bold text-foreground">لوحة محتوى تطبيق أهوه</h1>
        <Input type="email" required placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input type="password" required minLength={8} placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} />
        {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{mode === "in" ? "دخول" : "إنشاء حساب"}</Button>
        <button type="button" className="w-full text-sm text-primary" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "أول مرة؟ أنشئ حساب" : "عندي حساب"}
        </button>
      </form>
    </Center>
  );
}

function Dashboard({ email }: { email: string }) {
  const [tab, setTab] = useState<Section>("launch_ad");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("app_content").select("*").order("sort_order").order("created_at", { ascending: false });
    const list = (data ?? []) as Row[];
    setRows(list);
    const paths = list.map((r) => r.image_url).filter((p): p is string => !!p && !p.startsWith("http"));
    if (paths.length) {
      // Download through the signed-in session (admin-only storage rule checked
      // every time) instead of shareable signed links that outlive role removal.
      const map: Record<string, string> = {};
      await Promise.all(paths.map(async (p) => {
        const { data: blob } = await supabase.storage.from("app-content").download(p);
        if (blob) map[p] = URL.createObjectURL(blob);
      }));
      setPreviews((old) => { Object.values(old).forEach((u) => URL.revokeObjectURL(u)); return map; });
    }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const current = rows.filter((r) => r.section === tab);
  const meta = SECTIONS.find((s) => s.key === tab)!;

  const update = async (id: string, patch: Partial<Row>) => {
    await supabase.from("app_content").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
    load();
  };
  const remove = async (r: Row) => {
    if (!confirm("حذف العنصر ده؟")) return;
    await supabase.from("app_content").delete().eq("id", r.id);
    if (r.image_url && !r.image_url.startsWith("http")) await supabase.storage.from("app-content").remove([r.image_url]);
    load();
  };
  const move = async (i: number, dir: -1 | 1) => {
    const a = current[i], b = current[i + dir];
    if (!a || !b) return;
    await supabase.from("app_content").update({ sort_order: i + dir }).eq("id", a.id);
    await supabase.from("app_content").update({ sort_order: i }).eq("id", b.id);
    load();
  };

  return (
    <div dir="rtl" className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">محتوى تطبيق أهوه</h1>
            <p className="text-sm text-muted-foreground">أي تعديل هنا بيظهر في التطبيق خلال دقيقة من غير تحديث.</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">{email}<Button size="sm" variant="outline" onClick={() => supabase.auth.signOut()}>خروج</Button></div>
        </header>
        <nav className="flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <Button key={s.key} variant={tab === s.key ? "default" : "outline"} onClick={() => setTab(s.key)}>
              {s.label} ({rows.filter((r) => r.section === s.key).length})
            </Button>
          ))}
        </nav>
        <p className="text-sm text-muted-foreground">{meta.hint}</p>
        <NewItem section={tab} nextOrder={current.length} onSaved={load} />
        {loading ? <Loader2 className="animate-spin" /> : current.length === 0 ? (
          <p className="text-muted-foreground">مفيش عناصر — التطبيق هيعرض المحتوى الافتراضي لحد ما تضيف.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {current.map((r, i) => (
              <li key={r.id} className={`overflow-hidden rounded-2xl border border-border bg-card ${r.active ? "" : "opacity-50"}`}>
                {r.image_url && <img src={r.image_url.startsWith("http") ? r.image_url : previews[r.image_url]} alt={r.title} className="aspect-[4/3] w-full bg-muted object-contain" />}
                <div className="space-y-1 p-3 text-sm">
                  <p className="font-bold text-foreground">{r.title || "بدون عنوان"}</p>
                  {r.store_name && <p className="text-muted-foreground">{r.store_name} · {r.store_id}</p>}
                  {r.price_piasters != null && <p className="text-foreground">{r.price_piasters / 100} ج.م {r.old_price_piasters ? <s className="text-muted-foreground">{r.old_price_piasters / 100}</s> : null}</p>}
                  {r.ends_at && <p className="text-muted-foreground">ينتهي: {new Date(r.ends_at).toLocaleString("ar-EG")}</p>}
                  <div className="flex gap-1 pt-2">
                    <Button size="icon" variant="outline" onClick={() => move(i, -1)} aria-label="لفوق"><ArrowUp /></Button>
                    <Button size="icon" variant="outline" onClick={() => move(i, 1)} aria-label="لتحت"><ArrowDown /></Button>
                    <Button size="icon" variant="outline" onClick={() => update(r.id, { active: !r.active })} aria-label="إظهار/إخفاء">{r.active ? <Eye /> : <EyeOff />}</Button>
                    <Button size="icon" variant="destructive" onClick={() => remove(r)} aria-label="حذف"><Trash2 /></Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function NewItem({ section, nextOrder, onSaved }: { section: Section; nextOrder: number; onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [storeId, setStoreId] = useState("");
  const [storeName, setStoreName] = useState("");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const needsStore = section === "featured_store" || section === "flash_deal";
  const needsImage = section !== "featured_store";

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (needsImage && !file) return setErr("اختار صورة.");
    if (needsStore && !storeId.trim()) return setErr("رقم المتجر مطلوب.");
    setBusy(true);
    let image_url: string | null = null;
    if (file) {
      const path = `${section}/${crypto.randomUUID()}.${file.name.split(".").pop() || "jpg"}`;
      const { error } = await supabase.storage.from("app-content").upload(path, file, { contentType: file.type });
      if (error) { setBusy(false); return setErr("رفع الصورة فشل: " + error.message); }
      image_url = path;
    }
    const { error } = await supabase.from("app_content").insert({
      section, title: title.trim(), image_url, sort_order: nextOrder,
      store_id: storeId.trim() || null, store_name: storeName.trim() || null,
      price_piasters: price ? Math.round(Number(price) * 100) : null,
      old_price_piasters: oldPrice ? Math.round(Number(oldPrice) * 100) : null,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
    });
    setBusy(false);
    if (error) return setErr(error.message);
    setTitle(""); setFile(null); setStoreId(""); setStoreName(""); setPrice(""); setOldPrice(""); setEndsAt("");
    onSaved();
  };

  return (
    <form onSubmit={save} className="grid gap-2 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2">
      <Input placeholder={section === "flash_deal" ? "اسم المنتج" : "عنوان (اختياري)"} value={title} onChange={(e) => setTitle(e.target.value)} />
      {needsImage && (
        <label className="flex cursor-pointer items-center gap-2 rounded-md border border-input px-3 py-2 text-sm text-muted-foreground">
          <Upload className="size-4" />{file ? file.name : "اختار صورة (JPG/PNG حتى 5MB)"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      )}
      {needsStore && <Input placeholder="رقم المتجر (ID)" value={storeId} onChange={(e) => setStoreId(e.target.value)} />}
      {needsStore && <Input placeholder="اسم المتجر" value={storeName} onChange={(e) => setStoreName(e.target.value)} />}
      {section === "flash_deal" && <Input type="number" min="0" step="0.5" placeholder="السعر بعد الخصم (ج.م)" value={price} onChange={(e) => setPrice(e.target.value)} />}
      {section === "flash_deal" && <Input type="number" min="0" step="0.5" placeholder="السعر قبل الخصم (ج.م)" value={oldPrice} onChange={(e) => setOldPrice(e.target.value)} />}
      {(section === "flash_deal" || section === "launch_ad") && (
        <label className="text-sm text-muted-foreground sm:col-span-2">ينتهي في (اختياري)
          <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </label>
      )}
      {err && <p className="text-sm text-destructive sm:col-span-2">{err}</p>}
      <Button type="submit" disabled={busy} className="sm:col-span-2">{busy && <Loader2 className="animate-spin" />}إضافة</Button>
    </form>
  );
}
