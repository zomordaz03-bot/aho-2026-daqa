/** Launch promotions must never keep the customer away from Home. */
export const LAUNCH_PROMOTION_MS = 5_000;
export function isPromotionHome(pathname: string) {
  return pathname === "/home";
}
export function schedulePromotionClose(
  close: () => void,
  schedule: (callback: () => void, delay: number) => () => void = (callback, delay) => {
    const timer = setTimeout(callback, delay);
    return () => clearTimeout(timer);
  },
) {
  return schedule(close, LAUNCH_PROMOTION_MS);
}