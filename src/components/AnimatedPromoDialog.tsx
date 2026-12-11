import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ShoppingCart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { schedulePromotionClose } from "../../shared/launch-promotion";

export function AnimatedPromoDialog({ image, title, logo, onClose, onOrder, onNext, autoClose = false }: { image: string; title: string; logo?: string; onClose: () => void; onOrder?: () => void; onNext?: () => void; autoClose?: boolean }) {
  const [hidden, setHidden] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (autoClose) return schedulePromotionClose(() => closeRef.current());
  }, [autoClose]);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update(); document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogPortal>
    <DialogPrimitive.Overlay className="promo-backdrop fixed inset-0 z-[110] bg-foreground/65" />
    <DialogPrimitive.Content aria-describedby={undefined} className={`promo-dialog fixed inset-0 z-[111] flex items-center justify-center p-5 outline-none ${hidden ? "promo-paused" : ""}`} onPointerDownOutside={onClose}>
      <DialogTitle className="sr-only">{title || "إعلان"}</DialogTitle>
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true"><div key={image} className="promo-confetti">{Array.from({ length: 18 }, (_, i) => <i key={i} />)}</div></div>
      <div key={image} className="promo-content relative flex max-w-full flex-col items-center gap-4">
        <Button variant="secondary" size="icon" aria-label="إغلاق" onClick={onClose} className="size-12 shrink-0 self-end rounded-full shadow-sm"><X className="size-6" /></Button>
        {logo && <div className="flex w-full items-center gap-3 rounded-lg bg-card p-3 text-card-foreground"><img src={logo} alt="" className="size-11 object-contain" /><span className="font-bold">{title}</span></div>}
        <div className="overflow-hidden rounded-lg bg-card"><img src={image} alt={title} className="promo-artwork block max-w-full object-contain" onError={onNext ?? onClose} /></div>
        {onOrder && <Button className="promo-order min-h-14 w-full shrink-0 rounded-lg text-lg" onClick={onOrder}><ShoppingCart />اطلب الآن</Button>}
        {onNext && <Button variant="secondary" onClick={onNext} className="shrink-0">التالي</Button>}
      </div>
    </DialogPrimitive.Content>
  </DialogPortal></Dialog>;
}