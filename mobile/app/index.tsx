import { Redirect } from "expo-router";

/** The video cover plays first, then the retained illustrated introduction. */
export default function Splash() {
  return <Redirect href="/onboarding" />;
}
