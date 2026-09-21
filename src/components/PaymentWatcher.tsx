// بيتابع أي عملية دفع اتأكّدت في البوابة والعميل مرجعش للتطبيق بعدها
// (زي الدفع من تطبيق المحفظة) وبيطبّقها ويبلّغ العميل فورًا.
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useMe } from "@/lib/auth";
import { settlePendingPayments } from "@/lib/payment-apply";
import { notifications } from "@/lib/notifications";
import { formatEGP } from "@/lib/format";
import { PLUS_QUERY_KEY } from "@/lib/plus";

const POLL_MS = 20_000;

export function PaymentWatcher() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const busy = useRef(false);

  useEffect(() => {
    if (!me) return;
    let stopped = false;

    const run = async () => {
      if (busy.current || stopped || document.visibilityState === "hidden") return;
      busy.current = true;
      try {
        const settled = await settlePendingPayments();
        for (const item of settled) {
          toast.success(item.text, { description: formatEGP(item.intent.amountPiasters) });
          notifications.push({
            kind: "payment",
            title: item.text,
            body: formatEGP(item.intent.amountPiasters),
            href: item.intent.purpose === "order" ? "/orders" : "/wallet",
          });
        }
        if (settled.length) {
          void qc.invalidateQueries({ queryKey: ["wallet"] });
          void qc.invalidateQueries({ queryKey: ["orders"] });
          void qc.invalidateQueries({ queryKey: PLUS_QUERY_KEY });
        }
      } catch {
        /* نتجاهل — هنجرب تاني في الدورة الجاية */
      } finally {
        busy.current = false;
      }
    };

    void run();
    const id = window.setInterval(run, POLL_MS);
    const onFocus = () => void run();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      stopped = true;
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [me, qc]);

  return null;
}
