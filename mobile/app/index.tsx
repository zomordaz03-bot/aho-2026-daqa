import { Redirect } from "expo-router";

/** The root launch cover plays first; preserve the existing welcome flow. */
export default function Splash() {
  return <Redirect href="/onboarding" />;
}
