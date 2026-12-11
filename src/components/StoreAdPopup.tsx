import { useEffect, useState } from "react";
import type { Store } from "@/lib/types";
import { selectStorePromotion } from "../../shared/store-promotion";
import { AnimatedPromoDialog } from "./AnimatedPromoDialog";

let shownThisOpening = false;

/** One real store promotion when Home opens; no repeated interruptions. */
export function StoreAdPopup({ stores, onOpenStore }: { stores: Store[]; onOpenStore: (s: Store) => void }) {
  const [store, setStore] = useState<Store | null>(null);
  useEffect(() => {
    const selected = selectStorePromotion(stores.filter(s => {
      const flags = s as Store & { isTest?: boolean; isDemo?: boolean; test?: boolean; demo?: boolean };
      return !/تجريبي|تجريبى|\b(test|demo)\b/i.test(s.name) && !flags.isTest && !flags.isDemo && !flags.test && !flags.demo;
    }).map(s => ({ id: s._id, name: s.name, image: s.cover || s.logo || "", logo: s.logo || "", store: s })));
    const first = selected?.store;
    if (shownThisOpening || !first || document.hidden) return;
    shownThisOpening = true;
    setStore(first);
  }, [stores]);
  if (!store) return null;
  const close = () => setStore(null);
  return <AnimatedPromoDialog autoClose image={store.cover || store.logo || ""} logo={store.logo} title={store.name} onClose={close} onOrder={() => { close(); onOpenStore(store); }} />;
}