import { useEffect, useMemo, useRef, useState } from "react";
import type { Store } from "@/lib/types";
import { storeCoverUrl } from "@/lib/images";
import { AnimatedPromoDialog } from "./AnimatedPromoDialog";

const FIRST_DELAY = 12_000; // أول إعلان بعد 12 ثانية
const INTERVAL = 180_000; // إعلان جديد كل 3 دقايق
const LAST_KEY = "aho:ad:last";

/** إعلان متجر يظهر كل فترة مع زر تخطي */
export function StoreAdPopup({
  stores,
  onOpenStore,
}: {
  stores: Store[];
  onOpenStore: (s: Store) => void;
}) {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const seen = useRef(0);

  const pool = useMemo(() => stores.slice(0, 12), [stores]);

  useEffect(() => {
    if (!pool.length) return;
    let timer: ReturnType<typeof setTimeout>;

    const show = () => {
      if (document.hidden) return schedule(30_000);
      setIdx(seen.current % pool.length);
      seen.current += 1;
      setOpen(true);
      try {
        localStorage.setItem(LAST_KEY, String(Date.now()));
      } catch {
        /* ignore */
      }
    };

    const schedule = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(show, ms);
    };

    let last = 0;
    try {
      last = Number(localStorage.getItem(LAST_KEY) || 0);
    } catch {
      /* ignore */
    }
    const since = Date.now() - last;
    schedule(last && since < INTERVAL ? Math.max(INTERVAL - since, FIRST_DELAY) : FIRST_DELAY);

    const loop = setInterval(() => {
      if (!document.hidden) show();
    }, INTERVAL);

    return () => {
      clearTimeout(timer);
      clearInterval(loop);
    };
  }, [pool]);

  const close = () => {
    setOpen(false);
  };

  if (!open || !pool.length) return null;
  const store = pool[idx];
  if (!store) return null;
  return <AnimatedPromoDialog image={storeCoverUrl(store, 1200, 1200)} title={store.name} onClose={close} onOrder={() => { close(); onOpenStore(store); }} />;
}
