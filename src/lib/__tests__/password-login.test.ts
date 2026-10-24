import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  webApi: vi.fn(), mobileApi: vi.fn(), webSave: vi.fn(), mobileSave: vi.fn(),
}));
vi.mock("../api", () => ({ api: mocks.webApi, setAuthTokens: mocks.webSave }));
vi.mock("../../../mobile/src/lib/api", () => ({ api: mocks.mobileApi, auth: { set: mocks.mobileSave } }));
vi.mock("../../../mobile/src/lib/otp", () => ({
  extractTokens: (r: { accessToken?: string; refreshToken?: string }) => r?.accessToken ? r : undefined,
}));

import { passwordLogin as webLogin } from "../password-login";
import { passwordLogin as mobileLogin } from "../../../mobile/src/lib/password-login";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.webApi.mockResolvedValue({ accessToken: "test-access", refreshToken: "test-refresh" });
  mocks.mobileApi.mockResolvedValue({ accessToken: "test-access", refreshToken: "test-refresh" });
});

describe.each([
  { client: "web", login: webLogin, api: mocks.webApi, save: mocks.webSave },
  { client: "mobile", login: mobileLogin, api: mocks.mobileApi, save: mocks.mobileSave },
])("$client password login", ({ client, login, api, save }) => {
  it("first login on a new device saves the session using only the password endpoint", async () => {
    await login(" First@Example.com ", "test-password");
    expect(api.mock.calls).toEqual([["/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "first@example.com", password: "test-password", client }),
    }]]);
    expect(save).toHaveBeenCalledWith({ accessToken: "test-access", refreshToken: "test-refresh" });
  });
  it("repeat logins never request an OTP", async () => {
    await login("first@example.com", "test-password");
    await login("first@example.com", "test-password");
    expect(api.mock.calls.map(([path]) => path)).toEqual(["/auth/login", "/auth/login"]);
    expect(save).toHaveBeenCalledTimes(2);
  });
  it("does not establish a session when the password is rejected", async () => {
    api.mockRejectedValueOnce(new Error("invalid password"));
    await expect(login("first@example.com", "wrong-password")).rejects.toThrow("invalid password");
    expect(save).not.toHaveBeenCalled();
  });
  it("does not establish a session without returned tokens", async () => {
    api.mockResolvedValueOnce({});
    await expect(login("first@example.com", "test-password")).rejects.toThrow();
    expect(save).not.toHaveBeenCalled();
  });
});