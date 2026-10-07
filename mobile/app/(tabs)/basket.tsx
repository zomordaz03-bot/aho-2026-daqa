import { Redirect } from "expo-router";

/** Tab placeholder: pressing the cart tab opens the full cart screen. */
export default function BasketTab() {
  return <Redirect href="/cart" />;
}
