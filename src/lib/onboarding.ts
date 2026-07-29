// Welcome / onboarding gate.
// The intro story plays on every app launch (per browsing session), not once
// per device: the flag lives in sessionStorage so it resets when the app is
// closed and reopened, while still preventing a redirect loop inside a session.
const KEY = "aho_onboarded_session";

// In-memory fallback for WebViews where storage is blocked.
let seenThisRun = false;

export function isOnboarded(): boolean {
  if (seenThisRun) return true;
  try {
    if (sessionStorage.getItem(KEY) === "1") return true;
  } catch {
    /* storage blocked (some WebViews) */
  }
  return false;
}

export function markOnboarded() {
  seenThisRun = true;
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    /* ignore */
  }
  // Clear the legacy permanent flags so old installs stop skipping the story.
  try {
    localStorage.removeItem("aho_onboarded_v2");
  } catch {
    /* ignore */
  }
  try {
    document.cookie = "aho_onboarded_v2=; path=/; max-age=0; samesite=lax";
  } catch {
    /* ignore */
  }
}
