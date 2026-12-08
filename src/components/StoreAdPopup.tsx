import { useEffect, useState } from "react";
import type { Store } from "@/lib/types";
import { storeCoverUrl } from "@/lib/images";
import { AnimatedPromoDialog } from "./AnimatedPromoDialog";

let shownThisOpening = false;

/** One real store promotion when Home opens; no repeated interruptions. */
export function StoreAdPopup({ stores, onOpenStore }: { stores: Store[]; onOpenStore: (s: Store) => void }) {
  const [store, setStore] = useState<Store | null>(null);
  useEffect(() => {
    const first = stores[0];
    if (shownThisOpening || !first || document.hidden) return;
    shownThisOpening = true;
    setStore(first);
  }, [stores]);
  if (!store) return null;
  const close = () => setStore(null);
  return <AnimatedPromoDialog autoClose image={storeCoverUrl(store, 1200, 1200)} title={store.name} onClose={close} onOrder={() => { close(); onOpenStore(store); }} />;
}