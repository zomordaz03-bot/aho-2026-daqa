import { api, setAuthTokens } from "./api";

type LoginResult = {
  accessToken?: string;
  refreshToken?: string;
  tokens?: { accessToken?: string; refreshToken?: string };
};

/** Password login completes directly, without email OTP or device flags. */
export async function passwordLogin(email: string, password: string) {
  const result = await api<LoginResult>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: email.trim().toLowerCase(), password, client: "web" }),
  });
  const accessToken = result?.accessToken ?? result?.tokens?.accessToken;
  const refreshToken = result?.refreshToken ?? result?.tokens?.refreshToken;
  if (!accessToken) throw new Error("السيرفر مرجّعش بيانات الدخول — حاول تاني");
  setAuthTokens({ accessToken, refreshToken });
}