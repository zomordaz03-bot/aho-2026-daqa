import { Redirect } from "expo-router";
import { auth } from "@/lib/api";
import { onboardingDestination } from "@/lib/onboarding";
import { KEYS, storage } from "@/lib/storage";

/** The video cover plays first; returning customers skip the introduction. */
export default function Splash() {
  const destination = onboardingDestination(
    storage.getBoolean(KEYS.onboarded) === true,
    auth.isAuthenticated,
    storage.getBoolean(KEYS.guest) === true,
  );
  return <Redirect href={destination} />;
}
