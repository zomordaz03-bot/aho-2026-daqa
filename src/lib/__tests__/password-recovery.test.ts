import { afterEach, describe, expect, it, vi } from "vitest";
import { requestPasswordCode, resetPasswordWithCode } from "../password-recovery";

afterEach(() => vi.unstubAllGlobals());
function mockResponse(body: object, status = 200) {
  const mock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", mock);
  return mock;
}
describe("email OTP password recovery", () => {
  it("requests a code for the normalized email without saved session credentials", async () => {
    const fetch = mockResponse({ ok: true, data: { resendAfterSeconds: 45, expiresInSeconds: 600 } });
    expect(await requestPasswordCode(" Tester@Example.com ")).toEqual({ resendAfterSeconds: 45, expiresInSeconds: 600 });
    expect(fetch).toHaveBeenCalledWith("/api/proxy/auth/forgot-password", expect.objectContaining({ credentials: "omit", body: JSON.stringify({ email: "tester@example.com" }) }));
  });
  it("sends the email code and new password to the official reset contract", async () => {
    const fetch = mockResponse({ ok: true });
    await resetPasswordWithCode("tester@example.com", "123456", "new-password");
    expect(fetch).toHaveBeenCalledWith("/api/proxy/auth/reset-password", expect.objectContaining({ body: JSON.stringify({ email: "tester@example.com", code: "123456", newPassword: "new-password" }) }));
  });
  it("rejects a password shorter than eight characters before sending", async () => {
    const fetch = mockResponse({ ok: true });
    await expect(resetPasswordWithCode("tester@example.com", "123456", "1234567")).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("rejects a code that is not six digits", async () => {
    const fetch = mockResponse({ ok: true });
    await expect(resetPasswordWithCode("tester@example.com", "12345", "new-password")).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("does not report success when a 200 envelope reports failure", async () => {
    mockResponse({ ok: false, message: "Code expired" });
    await expect(resetPasswordWithCode("tester@example.com", "123456", "new-password")).rejects.toThrow("Code expired");
  });
  it("does not report sending success on a server error", async () => {
    mockResponse({ ok: false, message: "Mail unavailable" }, 502);
    await expect(requestPasswordCode("tester@example.com")).rejects.toThrow("Mail unavailable");
  });
});