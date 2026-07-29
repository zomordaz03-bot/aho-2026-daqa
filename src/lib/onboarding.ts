// Welcome / onboarding gate.
// Bump the version whenever the intro story changes so returning users see it again.
const KEY = "aho_onboarded_v2";

export function isOnboarded(): boolean {
  try {
    if (localStorage.getItem(KEY) === "1") return true;
  } catch {
    /* storage blocked (some WebViews) */
  }
  try {
    if (document.cookie.includes(`${KEY}=1`)) return true;
  } catch {
    /* ignore */
  }
  return false;
}

export function markOnboarded() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* ignore */
  }
  try {
    document.cookie = `${KEY}=1; path=/; max-age=31536000; samesite=lax`;
  } catch {
    /* ignore */
  }
}
