export type OnboardingDestination = "/onboarding" | "/(tabs)/home" | "/(auth)/login";

/** The launch video remains a root cover; this only chooses the route beneath it. */
export function onboardingDestination(
  onboarded: boolean,
  authenticated: boolean,
  guest = false,
): OnboardingDestination {
  if (!onboarded) return "/onboarding";
  // A visitor who chose to browse goes straight home; login stays one tap away.
  return authenticated || guest ? "/(tabs)/home" : "/(auth)/login";
}
