// Email OTP (sent via Resend) — same endpoint the website uses.
import type { AuthTokens } from "@/lib/api";

const ENDPOINT = "https://aho-2026-daqa.lovable.app/api/auth/otp";

export type OtpPurpose = "login" | "register";
export type PendingAuth = {
  email: string;
  purpose: OtpPurpose;
  tokens?: AuthTokens;
  redirect?: string;
};

let pending: PendingAuth | null = null;
export const setPendingAuth = (p: PendingAuth) => (pending = p);
export const getPendingAuth = () => pending;
export const clearPendingAuth = () => (pending = null);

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

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const REVIEW_ACCOUNTS = ["admin1@gmail.com"];
