// Remembers the page the user was on so we can bring them back after login.
const KEY = "aho_redirect_after_login";

const BLOCKED = ["/login", "/verify", "/logout", "/onboarding", "/login-help", "/install"];

export function isSafeRedirect(path: string | undefined | null): path is string {
  if (!path) return false;
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if (path.length > 2048 || /[\\\u0000-\u0020\u007f]/.test(path)) return false;
  try {
    const decoded = decodeURIComponent(path);
    if (/[\\\u0000-\u0020\u007f]/.test(decoded) || decoded.startsWith("//")) return false;
    if (new URL(path, "https://aho-eg.com").origin !== "https://aho-eg.com") return false;
  } catch { return false; }
  return !BLOCKED.some((b) => path === b || path.startsWith(`${b}?`) || path.startsWith(`${b}/`));
}

export function rememberRedirect(path: string) {
  if (!isSafeRedirect(path)) return;
  try {
    window.localStorage.setItem(KEY, path);
  } catch {
    /* ignore */
  }
}

export function peekRedirect(): string | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return isSafeRedirect(v) ? v : null;
  } catch {
    return null;
  }
}

export function clearRedirect() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Resolve the best destination after a successful login. */
export function resolveRedirect(fromSearch?: string): string {
  const target = isSafeRedirect(fromSearch) ? fromSearch : peekRedirect();
  clearRedirect();
  return target ?? "/home";
}
