import { useEffect, useState } from "react";
import { Bell } from "lucide-react";

const KEY = "aho:notify:asked";

/** طلب إذن الإشعارات بواجهة بالهوية قبل نافذة المتصفح */
export function NotifyPermissionPrompt() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    // داخل iframe (بريفيو) أو بدون HTTPS الإذن مرفوض من المتصفح أصلاً
    const blocked =
      !window.isSecureContext ||
      (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();
    if (blocked) return;
    let asked = "";
    try {
      asked = localStorage.getItem(KEY) || "";
    } catch {
      /* ignore */
    }
    if (asked || Notification.permission !== "default") return;
    const t = setTimeout(() => setOpen(true), 4000);
    return () => clearTimeout(t);
  }, []);

  const remember = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
  };

  const allow = () => {
    setBusy(true);
    remember();
    // نقفل فورًا: بعض المتصفحات مش بترجّع الوعد أبدًا لو الطلب اتمنع
    setOpen(false);
    setBusy(false);
    try {
      const res = Notification.requestPermission(() => {});
      if (res && typeof res.catch === "function") res.catch(() => {});
    } catch {
      /* ignore */
    }
  };

  const deny = () => {
    remember();
    setOpen(false);
  };


  if (!open) return null;

  return (
    <div className="fixed inset-0 z-101 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in sm:items-center">
      <div className="w-full max-w-sm rounded-3xl bg-card p-6 text-center shadow-2xl animate-scale-in">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
          <Bell className="h-7 w-7 text-[var(--brand)]" />
        </div>
        <p className="mt-4 text-base font-black leading-relaxed text-foreground">
          هل تريد السماح لتطبيق AHO بإرسال إشعارات إليك؟
        </p>
        <p className="mt-1 text-xs font-semibold text-muted-foreground">
          عشان يوصلك كل العروض وحالة طلبك أول بأول
        </p>

        <button
          onClick={allow}
          disabled={busy}
          className="mt-5 w-full rounded-2xl bg-[var(--brand)] py-3.5 text-sm font-black text-white shadow-brand transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
        >
          سماح
        </button>
        <button
          onClick={deny}
          className="mt-2 w-full rounded-2xl bg-muted py-3.5 text-sm font-black text-muted-foreground transition hover:brightness-95"
        >
          عدم السماح
        </button>
      </div>
    </div>
  );
}
