import { useRef, useState } from "react";
import { Camera, FileText, Loader2, X, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { getAccessToken } from "@/lib/api";
import { cartActions } from "@/lib/cart";
import { formatEGP } from "@/lib/format";
import type { Product } from "@/lib/types";

type RxItem = { name: string; dose: string | null; quantity: number; productId: string | null };

/** Shrinks the photo to ≤1600px JPEG so uploads stay fast. */
async function toDataUrl(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

export function PrescriptionScan({
  storeId,
  products,
  onDone,
}: {
  storeId: string;
  products: Product[];
  onDone: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [items, setItems] = useState<RxItem[] | null>(null);
  const [picked, setPicked] = useState<Record<number, boolean>>({});
  const byId = new Map(products.map((p) => [p._id, p]));

  const pick = async (file?: File) => {
    if (!file) return;
    if (!getAccessToken()) {
      toast.error("سجّل دخولك الأول عشان ترفع الروشتة");
      return;
    }
    setOpen(true);
    setBusy(true);
    setItems(null);
    try {
      const image = await toDataUrl(file);
      setPreview(image);
      const res = await fetch("/api/prescription", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getAccessToken()}` },
        body: JSON.stringify({ storeId, image }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; data?: { items: RxItem[] } } | null;
      if (!res.ok || !body?.ok) throw new Error(body?.error || "تعذر قراءة الروشتة");
      const list = body.data!.items;
      setItems(list);
      setPicked(Object.fromEntries(list.map((i, n) => [n, !!i.productId && !!byId.get(i.productId)?.isAvailable])));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "تعذر قراءة الروشتة");
      setOpen(false);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const addSelected = () => {
    let n = 0;
    items?.forEach((i, idx) => {
      const p = i.productId ? byId.get(i.productId) : undefined;
      if (picked[idx] && p?.isAvailable) {
        cartActions.addItem(storeId, p, i.quantity, [], 0);
        n++;
      }
    });
    toast.success(n ? `اتضاف ${n} صنف للسلة، والصيدلي هيراجع الروشتة` : "الروشتة اتبعتت للصيدلي يراجعها");
    setOpen(false);
    if (n) onDone();
  };

  return (
    <>
      <input ref={inputRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <button
        onClick={() => inputRef.current?.click()}
        className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-[var(--brand)] bg-[var(--brand)]/5 p-4 text-start"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white">
          <Camera className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-black">صوّر الروشتة</span>
          <span className="block text-xs text-muted-foreground">هنقرا الأدوية ونضيف المتوفر منها للسلة على طول</span>
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={() => !busy && setOpen(false)}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-card p-5 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-black"><FileText className="h-5 w-5 text-[var(--brand)]" /> أدوية الروشتة</h3>
              {!busy && <button onClick={() => setOpen(false)} aria-label="إغلاق"><X className="h-5 w-5" /></button>}
            </div>
            {preview && <img src={preview} alt="الروشتة" className="mb-4 max-h-40 w-full rounded-2xl object-contain bg-muted" />}
            {busy && (
              <div className="flex flex-col items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-7 w-7 animate-spin text-[var(--brand)]" /> بنقرا الروشتة...
              </div>
            )}
            {items && (
              <>
                {items.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">ماقدرناش نحدد أدوية، الصيدلي هيراجع الصورة ويكلمك.</p>}
                <ul className="space-y-2">
                  {items.map((i, idx) => {
                    const p = i.productId ? byId.get(i.productId) : undefined;
                    const ok = !!p?.isAvailable;
                    return (
                      <li key={idx} className="flex items-center gap-3 rounded-2xl border border-border p-3">
                        <button
                          disabled={!ok}
                          onClick={() => setPicked((s) => ({ ...s, [idx]: !s[idx] }))}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${picked[idx] ? "border-[var(--brand)] bg-[var(--brand)] text-white" : "border-border"} disabled:opacity-30`}
                          aria-label={`اختيار ${i.name}`}
                        >
                          {picked[idx] && <Check className="h-4 w-4" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold" dir="auto">{i.name}{i.dose ? ` — ${i.dose}` : ""}</p>
                          <p className={`text-xs ${ok ? "text-emerald-600" : "text-muted-foreground"}`}>
                            {ok ? `متوفر: ${p!.name} · ${formatEGP(p!.price)} × ${i.quantity}` : "غير متوفر حاليًا — الصيدلي هيوفّره أو يقترح بديل"}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <button onClick={addSelected} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-gradient py-3 text-sm font-black text-white shadow-brand">
                  <Plus className="h-4 w-4" /> أضف المختار للسلة
                </button>
                <p className="mt-2 text-center text-[11px] text-muted-foreground">صورة الروشتة اتبعتت للصيدلي عشان يراجعها قبل التوصيل.</p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
