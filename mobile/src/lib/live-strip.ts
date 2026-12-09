import { useQuery } from "@tanstack/react-query";
import { meQuery, ordersQuery } from "./queries";
import { activeOrders } from "./home-strips";

/** Height of the pinned live-order strip plus its gap above the tab bar. */
export const LIVE_STRIP_HEIGHT = 56;
export const LIVE_STRIP_GAP = 8;

/** Signed-in customer's in-progress orders, newest first (shared react-query cache). */
export function useLiveOrders() {
  const me = useQuery(meQuery());
  const orders = useQuery({ ...ordersQuery(), enabled: me.isSuccess, refetchInterval: 30_000 });
  return activeOrders(orders.data);
}
