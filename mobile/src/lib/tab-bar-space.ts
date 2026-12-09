import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Height of the floating bottom bar (pill + raised Home button), excluding the safe area. */
export const TAB_BAR_HEIGHT = 72;
export const TAB_BAR_GAP = 10;

/** Bottom space tab screens leave so their last item is never hidden behind the floating bar. */
export function tabBarSpace(bottomInset: number): number {
  return TAB_BAR_HEIGHT + TAB_BAR_GAP + Math.max(bottomInset, 8) + 16;
}

export function useTabBarSpace(): number {
  return tabBarSpace(useSafeAreaInsets().bottom);
}
