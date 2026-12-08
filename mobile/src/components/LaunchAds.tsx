import { useEffect, useState } from "react";
import { usePathname, useRouter } from "expo-router";
import { AnimatedPromoModal } from "./AnimatedPromoModal";
import { useAppContent } from "@/lib/app-content";
import { createLaunchAdGate, type ContentItem } from "@/lib/app-content-contract";
import { isPromotionHome, schedulePromotionClose } from "../../../shared/launch-promotion";

// Shown once per app launch, right after the intro video, when the dashboard has ads.
const launchGate = createLaunchAdGate();

export function LaunchAds({ videoDone }: { videoDone: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const ads = useAppContent("launch_ad").filter((a) => a.image);
  const [index, setIndex] = useState<number | null>(null);
  const [openingAds, setOpeningAds] = useState<ContentItem[]>([]);

  useEffect(() => {
    if (launchGate.claim(videoDone && isPromotionHome(pathname), ads.length)) {
      setOpeningAds(ads);
      setIndex(0);
    }
  }, [videoDone, ads, pathname]);

  useEffect(() => {
    if (index === null) return;
    if (!isPromotionHome(pathname)) { setIndex(null); return; }
    return schedulePromotionClose(() => setIndex(null));
  }, [index, pathname]);

  if (index === null || !openingAds[index]) return null;
  const ad = openingAds[index];
  const next = () => setIndex(index + 1 < openingAds.length ? index + 1 : null);

  if (!ad.image) return null;
  return <AnimatedPromoModal image={ad.image} title={ad.title} index={index} total={openingAds.length}
    onClose={() => setIndex(null)} onNext={next}
    {...(ad.storeId ? { onOrder: () => { setIndex(null); router.push(`/store/${ad.storeId}`); } } : {})} />;
}
