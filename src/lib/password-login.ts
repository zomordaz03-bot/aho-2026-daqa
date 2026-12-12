import { api, setAuthTokens } from "./api";
import { identifierError, loginBody, parseLoginIdentifier, type LoginIdentifier } from "../../shared/login-identifier";

type LoginResult = {
  accessToken?: string;
  refreshToken?: string;
  tokens?: { accessToken?: string; refreshToken?: string };
};

/**
 * Password login completes directly, without OTP or device flags.
 * Accepts an email or (once U75 is live) an Egyptian mobile number.
 */
export async function passwordLogin(identifier: string | LoginIdentifier, password: string) {
  const id = typeof identifier === "string" ? parseLoginIdentifier(identifier) : identifier;
  if (!id) throw new Error(identifierError());
  const result = await api<LoginResult>("/auth/login", {
    method: "POST",
    body: JSON.stringify(loginBody(id, password, "web")),
  });
  const accessToken = result?.accessToken ?? result?.tokens?.accessToken;
  const refreshToken = result?.refreshToken ?? result?.tokens?.refreshToken;
  if (!accessToken) throw new Error("السيرفر مرجّعش بيانات الدخول — حاول تاني");
  setAuthTokens({ accessToken, refreshToken });
}
