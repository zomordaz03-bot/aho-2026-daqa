import { useEffect, useState } from "react";
import { usePathname, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { AnimatedPromoModal } from "./AnimatedPromoModal";
import { useAppContent } from "@/lib/app-content";
import { createLaunchAdGate } from "@/lib/app-content-contract";
import { storesQuery } from "@/lib/queries";
import { isTestStore } from "@/lib/home-display";
import { isPromotionHome, schedulePromotionClose } from "../../../shared/launch-promotion";
import { selectStorePromotion, type StorePromotion } from "../../../shared/store-promotion";

const launchGate = createLaunchAdGate();
export function LaunchAds({ videoDone }: { videoDone: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const ads = useAppContent("launch_ad");
  const stores = useQuery({ ...storesQuery(), enabled: videoDone && isPromotionHome(pathname) });
  const [openingAd, setOpeningAd] = useState<StorePromotion | null>(null);
  useEffect(() => {
    if (!videoDone || !isPromotionHome(pathname) || stores.isFetching) return;
    const candidates = (stores.data ?? []).filter(store => !isTestStore(store as typeof store & Record<string, unknown>)).map(store => ({
      id: store._id, name: store.name, logo: store.logo ?? "",
      image: ads.find(ad => ad.storeId === store._id)?.image || store.cover || store.logo || "",
    }));
    const selected = selectStorePromotion(candidates);
    if (selected && launchGate.claim(true, 1)) setOpeningAd(selected);
  }, [videoDone, pathname, stores.data, stores.isFetching, ads]);
  useEffect(() => {
    if (!openingAd) return;
    if (!isPromotionHome(pathname)) { setOpeningAd(null); return; }
    return schedulePromotionClose(() => setOpeningAd(null));
  }, [openingAd, pathname]);
  if (!openingAd) return null;
  return <AnimatedPromoModal image={openingAd.image} title={openingAd.name} logo={openingAd.logo}
    onClose={() => setOpeningAd(null)} onOrder={() => { setOpeningAd(null); router.push(`/store/${openingAd.id}`); }} />;
}
