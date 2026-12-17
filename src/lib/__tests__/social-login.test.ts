import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { saved, phoneApi } = vi.hoisted(() => ({ saved: vi.fn(), phoneApi: vi.fn() }));
vi.mock("../api", async (original) => ({ ...await original<typeof import("../api")>(), setAuthTokens: saved, api: phoneApi }));
import { APPLE_RETURN_URL, APPLE_SERVICE_ID, appleSignIn, appleProof, exchangeSocialProof, updateSocialPhone } from "../social-login";

beforeEach(() => { vi.clearAllMocks(); });
afterEach(() => { vi.unstubAllGlobals(); });
const respond = (body: unknown, status = 200) => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
};
describe("official AHO browser social login", () => {
  it("initializes Apple with the approved customer web identifiers and a popup challenge", async () => {
    const init = vi.fn();
    const signIn = vi.fn().mockResolvedValue({ authorization: { state: "expected", id_token: "apple-proof" } });
    vi.stubGlobal("window", { AppleID: { auth: { init, signIn } } });
    expect(APPLE_SERVICE_ID).toBe("com.aho.mohamedessa.web");
    expect(APPLE_RETURN_URL).toBe("https://aho-server.online/api/auth/apple-callback");
    await expect(appleSignIn("expected", "raw-nonce", "hashed-nonce")).resolves.toEqual({ identityToken: "apple-proof", nonce: "raw-nonce" });
    expect(init).toHaveBeenCalledWith({ clientId: APPLE_SERVICE_ID, scope: "name email", redirectURI: APPLE_RETURN_URL, state: "expected", nonce: "hashed-nonce", usePopup: true });
    expect(signIn).toHaveBeenCalledOnce();
  });
  it("saves a normalized Egyptian phone through the existing profile contract", async () => {
    await updateSocialPhone("+٢٠١٠١٢٣٤٥٦٧٨");
    expect(phoneApi).toHaveBeenCalledWith("/auth/me", { method: "PATCH", body: JSON.stringify({ phone: "01012345678" }) });
  });
  it("rejects invalid phones before any profile write", async () => {
    await expect(updateSocialPhone("123")).rejects.toThrow("رقم موبايل مصري");
    expect(phoneApi).not.toHaveBeenCalled();
  });
  it("exchanges a Google proof with the customer web contract and saves only the server session", async () => {
    const fetcher = respond({ data: { tokens: { accessToken: "server-access", refreshToken: "server-refresh" }, needsPhone: false } });
    await expect(exchangeSocialProof("google", { idToken: "provider-proof" })).resolves.toEqual({ needsPhone: false });
    expect(fetcher).toHaveBeenCalledWith("/api/proxy/auth/oauth/google", expect.objectContaining({ credentials: "omit", body: JSON.stringify({ idToken: "provider-proof", app: "customer", client: "web" }) }));
    expect(saved).toHaveBeenCalledWith({ accessToken: "server-access", refreshToken: "server-refresh" });
  });
  it("requires phone completion when the server says so", async () => {
    respond({ accessToken: "server-access", needsPhone: true });
    await expect(exchangeSocialProof("google", { idToken: "proof" })).resolves.toEqual({ needsPhone: true });
  });
  it("keeps existing accounts separate when the server requires password login", async () => {
    respond({ reason: "ACCOUNT_EXISTS_LOGIN_REQUIRED" }, 409);
    await expect(exchangeSocialProof("google", { idToken: "proof" })).rejects.toThrow("عندك حساب بنفس الإيميل");
    expect(saved).not.toHaveBeenCalled();
  });
  it("does not establish a session without a server token", async () => {
    respond({ data: { user: { id: "customer" } } });
    await expect(exchangeSocialProof("google", { idToken: "proof" })).rejects.toThrow("السيرفر مرجّعش");
    expect(saved).not.toHaveBeenCalled();
  });
  it("does not accept a provider proof for a different provider", async () => {
    const fetcher = respond({ accessToken: "not-used" });
    await expect(exchangeSocialProof("apple", { idToken: "proof" })).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("rejects Apple results from another state", () => {
    expect(() => appleProof({ authorization: { state: "other", id_token: "proof" } }, "expected", "raw-nonce")).toThrow();
  });
  it("retains the raw Apple nonce and first-login name for server validation", async () => {
    const proof = appleProof({ authorization: { state: "expected", id_token: "apple-proof", code: "code" }, user: { name: { firstName: "Ali", lastName: "Hussen" } } }, "expected", "raw-nonce");
    expect(proof).toEqual({ identityToken: "apple-proof", authorizationCode: "code", nonce: "raw-nonce", fullName: "Ali Hussen" });
    const fetcher = respond({ accessToken: "server-access", user: { phone: "01012345678" } });
    await expect(exchangeSocialProof("apple", proof)).resolves.toEqual({ needsPhone: false });
    expect(fetcher).toHaveBeenCalledWith("/api/proxy/auth/oauth/apple", expect.objectContaining({ body: JSON.stringify({ ...proof, app: "customer", client: "web" }) }));
  });
});