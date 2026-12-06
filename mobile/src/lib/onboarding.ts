export type OnboardingDestination = "/onboarding" | "/(tabs)/home" | "/(auth)/login";

/** The launch video remains a root cover; this only chooses the route beneath it. */
export function onboardingDestination(
  onboarded: boolean,
  authenticated: boolean,
): OnboardingDestination {
  if (!onboarded) return "/onboarding";
  return authenticated ? "/(tabs)/home" : "/(auth)/login";
}
