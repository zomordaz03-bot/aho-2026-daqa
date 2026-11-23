// Email OTP (sent via Resend) — same endpoint the website uses.
import type { AuthTokens } from "@/lib/api";
import { secureGetJSON, secureRemove, secureSetJSON } from "@/lib/secure-storage";
import { onAccountChange } from "./storage";

const ENDPOINT = "https://aho-server.online/api/auth/otp";
const PENDING_KEY = "auth.pending";

export type OtpPurpose = "login" | "register";
export type PendingAuth = {
  email: string;
  purpose: OtpPurpose;
  tokens?: AuthTokens;
  redirect?: string;
};

/**
 * The pending login is persisted (encrypted) — Android often kills the app
 * while the customer opens their mail to read the code, and losing the tokens
 * then left them "signed in" with no session (every screen said الجلسة انتهت).
 */
let pending: PendingAuth | null = null;
onAccountChange(() => { pending = null; });
export const setPendingAuth = (p: PendingAuth) => {
  pending = p;
  secureSetJSON(PENDING_KEY, p);
};
export const getPendingAuth = () => pending ?? secureGetJSON<PendingAuth>(PENDING_KEY);
export const clearPendingAuth = () => {
  pending = null;
  secureRemove(PENDING_KEY);
};

/** Login/register responses come as `{ tokens: {...} }` or flat `{ accessToken }`. */
export function extractTokens(res: unknown): AuthTokens | undefined {
  const r = (res ?? {}) as AuthTokens & { tokens?: AuthTokens };
  const accessToken = r.accessToken ?? r.tokens?.accessToken;
  const refreshToken = r.refreshToken ?? r.tokens?.refreshToken;
  return accessToken ? { accessToken, refreshToken } : undefined;
}

async function call(method: "POST" | "PUT", body: Record<string, unknown>) {
  const res = await fetch(ENDPOINT, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!res.ok || !data?.ok) throw new Error(data?.error || "حصلت مشكلة، حاول تاني");
  return data;
}

export const sendOtp = (email: string, purpose: OtpPurpose) => call("POST", { email, purpose });
export const verifyOtp = (email: string, code: string, purpose: OtpPurpose) =>
  call("PUT", { email, code, purpose });

/**
 * Device-local "this email was verified once" flag — OTP (email code) is asked
 * only the first time; later logins go straight in with email + password.
 * The password is still required every login, so this stays safe.
 */
const VERIFIED_KEY = "auth.email-verified";
type VerifiedMap = Record<string, number>;

const readVerified = (): VerifiedMap => secureGetJSON<VerifiedMap>(VERIFIED_KEY) ?? {};

export const isEmailVerified = (email: string) => {
  const at = readVerified()[email.trim().toLowerCase()];
  return typeof at === "number" && at > 0;
};

export const markEmailVerified = (email: string) => {
  const map = readVerified();
  map[email.trim().toLowerCase()] = Date.now();
  secureSetJSON(VERIFIED_KEY, map);
};

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const REVIEW_ACCOUNTS = ["admin1@gmail.com"];
