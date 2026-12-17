import { api, ApiError, setAuthTokens } from "./api";
import { normalizeEgyptMobile } from "../../shared/login-identifier";
import { APPLE_WEB_REDIRECT_URI, APPLE_WEB_SERVICES_ID } from "../../shared/apple-web-auth";

// Public OAuth identifier already used by the native customer app.
export const GOOGLE_WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || "298635346313-l58bqva66c6l0tnjcckdn8hiq3kp8j7o.apps.googleusercontent.com";
// Public customer web identifiers confirmed in Apple Developer; native Apple uses its own App ID.
export const APPLE_SERVICE_ID = import.meta.env.VITE_APPLE_SERVICE_ID || APPLE_WEB_SERVICES_ID;
export const APPLE_RETURN_URL = import.meta.env.VITE_APPLE_RETURN_URL || APPLE_WEB_REDIRECT_URI;

export type SocialProvider = "google" | "apple";
export type SocialProof = { idToken: string } | { identityToken: string; authorizationCode?: string; nonce: string; fullName?: string };
export type AppleResult = { authorization: { id_token: string; code?: string; state?: string }; user?: { name?: { firstName?: string; lastName?: string } } };
export type GoogleIdentity = {
  initialize: (config: { client_id: string; callback: (response: { credential: string }) => void; auto_select: boolean }) => void;
  renderButton: (element: HTMLElement, options: { theme: string; size: string; text: string; shape: string; width: number; locale: string }) => void;
};
type AppleAuth = {
  init: (config: { clientId: string; scope: string; redirectURI: string; state: string; nonce: string; usePopup: boolean }) => void;
  signIn: () => Promise<AppleResult>;
};

function sdkWindow() {
  return window as Window & { google?: { accounts?: { id?: GoogleIdentity } }; AppleID?: { auth: AppleAuth } };
}

function loadScript(id: string, src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const old = document.getElementById(id);
    if (old?.dataset.loaded === "true") return resolve();
    const script = old ?? document.createElement("script");
    const deadline = window.setTimeout(() => finish(new Error("تعذر تحميل خدمة الدخول. راجع اتصالك وحاول تاني.")), 15000);
    const finish = (error?: Error) => {
      window.clearTimeout(deadline);
      script.removeEventListener("load", loaded);
      script.removeEventListener("error", failed);
      if (error) { script.remove(); reject(error); }
      else { script.dataset.loaded = "true"; resolve(); }
    };
    const loaded = () => finish();
    const failed = () => finish(new Error("تعذر تحميل خدمة الدخول. راجع اتصالك وحاول تاني."));
    script.addEventListener("load", loaded);
    script.addEventListener("error", failed);
    if (!old) {
      const tag = script as HTMLScriptElement;
      tag.id = id;
      tag.src = src;
      tag.async = true;
      document.head.append(tag);
    }
  });
}

export async function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (!sdkWindow().google?.accounts?.id) await loadScript("aho-google-identity", "https://accounts.google.com/gsi/client");
  const sdk = sdkWindow().google?.accounts?.id;
  if (!sdk) throw new Error("تعذر تحميل تسجيل الدخول بجوجل.");
  return sdk;
}

export async function loadAppleIdentity() {
  if (!sdkWindow().AppleID?.auth) await loadScript("aho-apple-identity", "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js");
  if (!sdkWindow().AppleID?.auth) throw new Error("تعذر تحميل تسجيل الدخول مع Apple.");
}

export function appleProof(result: AppleResult, state: string, nonce: string): SocialProof {
  if (result.authorization?.state !== state || !result.authorization.id_token) throw new Error("تعذر التأكد من جلسة Apple. حاول تاني.");
  const fullName = [result.user?.name?.firstName, result.user?.name?.lastName].filter(Boolean).join(" ").trim();
  return {
    identityToken: result.authorization.id_token,
    ...(result.authorization.code ? { authorizationCode: result.authorization.code } : {}),
    nonce,
    ...(fullName ? { fullName } : {}),
  };
}

export function appleSignIn(state: string, nonce: string, hashedNonce: string): Promise<SocialProof> {
  const sdk = sdkWindow().AppleID?.auth;
  if (!sdk || !APPLE_SERVICE_ID || !APPLE_RETURN_URL) throw new Error("دخول Apple يحتاج استكمال إعدادات الويب.");
  sdk.init({ clientId: APPLE_SERVICE_ID, scope: "name email", redirectURI: APPLE_RETURN_URL, state, nonce: hashedNonce, usePopup: true });
  return sdk.signIn().then((result) => appleProof(result, state, nonce));
}

/** Only the official AHO server may validate the proof and issue an AHO session. */
export async function exchangeSocialProof(provider: SocialProvider, proof: SocialProof): Promise<{ needsPhone: boolean }> {
  if ((provider === "google" && !("idToken" in proof && proof.idToken)) || (provider === "apple" && !("identityToken" in proof && proof.identityToken && proof.nonce))) throw new Error("تعذر التأكد من حسابك. حاول تاني.");
  const response = await fetch(`/api/proxy/auth/oauth/${provider}`, {
    method: "POST", credentials: "omit", headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...proof, app: "customer", client: "web" }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = body?.reason === "ACCOUNT_EXISTS_LOGIN_REQUIRED"
      ? "عندك حساب بنفس الإيميل. ادخل بالإيميل وكلمة المرور الأول."
      : body?.reason === "OAUTH_TOKEN_INVALID" ? "تعذر التأكد من حسابك. حاول تاني."
        : body?.message || "تعذر تسجيل الدخول. حاول تاني.";
    throw new ApiError(message, response.status, body?.reason);
  }
  const data = body?.data ?? body;
  const accessToken = data?.accessToken ?? data?.tokens?.accessToken;
  const refreshToken = data?.refreshToken ?? data?.tokens?.refreshToken;
  if (typeof accessToken !== "string" || !accessToken.trim()) throw new Error("السيرفر مرجّعش بيانات الدخول — حاول تاني");
  setAuthTokens({ accessToken, ...(typeof refreshToken === "string" ? { refreshToken } : {}) });
  return { needsPhone: typeof data.needsPhone === "boolean" ? data.needsPhone : Boolean(data.user) && !data.user.phone };
}

export async function updateSocialPhone(phone: string) {
  const normalized = normalizeEgyptMobile(phone);
  if (!normalized) throw new Error("اكتب رقم موبايل مصري صحيح (01xxxxxxxxx).");
  return api("/auth/me", { method: "PATCH", body: JSON.stringify({ phone: normalized }) });
}