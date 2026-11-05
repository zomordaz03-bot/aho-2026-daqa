import { Redirect } from "expo-router";

/** Old cart address: the basket now lives inside the bottom tabs so the tab bar stays visible. */
export default function CartRedirect() {
  return <Redirect href="/(tabs)/basket" />;
}
