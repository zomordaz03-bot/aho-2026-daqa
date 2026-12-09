import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LIVE_STRIP_GAP, LIVE_STRIP_HEIGHT, useLiveOrders } from "./live-strip";

/** Height of the floating bottom bar (pill + raised Home button), excluding the safe area. */
export const TAB_BAR_HEIGHT = 72;
export const TAB_BAR_GAP = 10;

/** Bottom space tab screens leave so their last item is never hidden behind the floating bar (and live strip). */
export function tabBarSpace(bottomInset: number, liveStrip = false): number {
  return TAB_BAR_HEIGHT + TAB_BAR_GAP + Math.max(bottomInset, 8) + 16 + (liveStrip ? LIVE_STRIP_HEIGHT + LIVE_STRIP_GAP : 0);
}

export function useTabBarSpace(): number {
  const live = useLiveOrders().length > 0;
  return tabBarSpace(useSafeAreaInsets().bottom, live);
}
