// Email OTP (sent via Resend) — same endpoint the website uses.
import { api, type AuthTokens } from "@/lib/api";
import { secureGetJSON, secureRemove, secureSetJSON } from "@/lib/secure-storage";
import { onAccountChange } from "./storage";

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
  return api("/api/auth/otp", { destination: "bridge", authenticated: false, retry: false, method, body: JSON.stringify(body) });
}

/** The server binds each code to a private requestId returned only to the requester. */
const REQUEST_KEY = "auth.otp-request";
type OtpRequest = { email: string; purpose: OtpPurpose; requestId: string };

export async function sendOtp(email: string, purpose: OtpPurpose) {
  const res = (await call("POST", { email, purpose })) as { requestId?: string; data?: { requestId?: string } } | null;
  const requestId = res?.requestId ?? res?.data?.requestId;
  if (requestId) secureSetJSON(REQUEST_KEY, { email: email.trim().toLowerCase(), purpose, requestId } satisfies OtpRequest);
  return res;
}

export const verifyOtp = (email: string, code: string, purpose: OtpPurpose) => {
  const saved = secureGetJSON<OtpRequest>(REQUEST_KEY);
  const requestId = saved && saved.email === email.trim().toLowerCase() && saved.purpose === purpose ? saved.requestId : undefined;
  return call("PUT", { email, code, purpose, requestId });
};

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
