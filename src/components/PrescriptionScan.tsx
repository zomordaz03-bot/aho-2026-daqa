import { useRef, useState } from "react";
import { Camera, ImagePlus, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { cartActions, useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";

async function toDataUrl(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("اختار صورة للروشتة");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("تعذر تجهيز الصورة");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL("image/jpeg", 0.85);
    if (image.length > 7_000_000) throw new Error("حجم الصورة كبير، اختار صورة أصغر");
    return image;
  } finally { bitmap.close(); }
}

export function PrescriptionScan({ storeId, onDone, disabled = false }: { storeId: string; onDone?: () => void; disabled?: boolean }) {
  const cart = useCart();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const photo = cart.storeId === storeId ? cart.prescription : undefined;
  const choose = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const image = await toDataUrl(file);
      if (cart.storeId && cart.storeId !== storeId && cart.items.length && !window.confirm("سلتك من متجر تاني. تستبدلها بطلب الصيدلية؟")) return;
      cartActions.attachPrescription(storeId, { image });
    } catch (error) { toast.error(error instanceof Error ? error.message : "تعذر تجهيز الصورة"); }
    finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
      if (cameraInput.current) cameraInput.current.value = "";
    }
  };
  return <section className="space-y-3" aria-label="روشتة الطلب">
    <h2 className="flex items-center gap-2 text-sm font-bold"><FileText className="size-4 text-primary" />روشتة الطلب</h2>
    <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => void choose(e.target.files?.[0])} />
    <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void choose(e.target.files?.[0])} />
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={disabled || busy} onClick={() => fileInput.current?.click()}><ImagePlus />من الجهاز</Button>
      <Button variant="outline" disabled={disabled || busy} onClick={() => cameraInput.current?.click()}><Camera />صوّر الروشتة</Button>
    </div>
    {busy && <p role="status" className="text-xs text-muted-foreground">جاري تجهيز الصورة…</p>}
    {photo && <>
      <img src={photo.image} alt="صورة الروشتة المرفقة" className="h-56 w-full rounded-lg bg-muted object-contain" />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="icon" variant="ghost" title="إزالة الروشتة" aria-label="إزالة الروشتة" disabled={disabled || busy} onClick={() => cartActions.removePrescription()}><Trash2 /></Button>
        {onDone && <Button disabled={disabled || busy} onClick={onDone}>متابعة الطلب</Button>}
      </div>
    </>}
  </section>;
}
