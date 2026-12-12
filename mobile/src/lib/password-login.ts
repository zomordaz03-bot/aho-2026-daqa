import { api, auth, type AuthTokens } from "./api";
import { extractTokens } from "./otp";
import { identifierError, loginBody, parseLoginIdentifier, type LoginIdentifier } from "../../../shared/login-identifier";

/**
 * Password login completes directly, without OTP or device flags.
 * Accepts an email or (once U75 is live) an Egyptian mobile number.
 */
export async function passwordLogin(identifier: string | LoginIdentifier, password: string) {
  const id = typeof identifier === "string" ? parseLoginIdentifier(identifier) : identifier;
  if (!id) throw new Error(identifierError());
  const result = await api<AuthTokens>("/auth/login", {
    method: "POST",
    body: JSON.stringify(loginBody(id, password, "mobile")),
  });
  const tokens = extractTokens(result);
  if (!tokens) throw new Error("السيرفر مرجّعش بيانات الدخول — حاول تاني");
  // JWT subject wins where available; an explicit identifier also isolates opaque sessions.
  const user = (result as AuthTokens & { user?: { _id?: string; id?: string } }).user;
  auth.set(tokens, user?._id ?? user?.id ?? (id.kind === "email" ? id.email : id.phone));
}
