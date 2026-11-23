const PRIVATE_KEYS = ["aho.cart.v1", "aho.favorites.v1", "aho_selected_address", "aho_promo", "aho_wallet_v1", "aho_wallet_holds_v1", "aho.group-orders.v1", "aho:order-notify:v1", "aho_geo", "aho_notifications_v1"];
export const ACCOUNT_CLEARED_EVENT = "aho:account-cleared";
let generation = 0;
export const browserAccountGeneration = () => generation;
export function clearBrowserAccountData() {
  if (typeof window === "undefined") return;
  generation++;
  for (const key of PRIVATE_KEYS) window.localStorage.removeItem(key);
  window.sessionStorage.removeItem("aho_pending_auth");
  window.dispatchEvent(new Event(ACCOUNT_CLEARED_EVENT));
}