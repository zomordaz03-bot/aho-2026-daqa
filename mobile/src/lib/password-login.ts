import { api, auth, type AuthTokens } from "./api";
import { extractTokens } from "./otp";

/** Password login completes directly, without email OTP or device flags. */
export async function passwordLogin(email: string, password: string) {
  const result = await api<AuthTokens>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: email.trim().toLowerCase(), password, client: "mobile" }),
  });
  const tokens = extractTokens(result);
  if (!tokens) throw new Error("السيرفر مرجّعش بيانات الدخول — حاول تاني");
  // JWT subject wins where available; an explicit email identifier also isolates opaque sessions.
  const user = (result as AuthTokens & { user?: { _id?: string; id?: string } }).user;
  auth.set(tokens, user?._id ?? user?.id ?? email.trim().toLowerCase());
}