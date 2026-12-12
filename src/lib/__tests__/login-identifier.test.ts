import { describe, expect, it } from "vitest";
import { loginBody, normalizeEgyptMobile, parseLoginIdentifier, PHONE_LOGIN_ENABLED } from "../../../shared/login-identifier";

describe("website login identifier (U75)", () => {
  it("enables phone login while retaining email and the rollback gate", () => {
    expect(PHONE_LOGIN_ENABLED).toBe(true);
    expect(parseLoginIdentifier("01012345678")).toEqual({ kind: "phone", phone: "01012345678" });
    expect(parseLoginIdentifier("01012345678", false)).toBeNull();
    expect(loginBody(parseLoginIdentifier("A@B.co")!, "pw", "web")).toEqual({ email: "a@b.co", password: "pw", client: "web" });
  });

  it("normalises Egyptian mobiles and sends only `phone` when enabled", () => {
    expect(normalizeEgyptMobile("+20 112 345 6789")).toBe("01123456789");
    const id = parseLoginIdentifier("٠١٢٣٤٥٦٧٨٩٠", true);
    expect(id).toEqual({ kind: "phone", phone: "01234567890" });
    expect(loginBody(id!, "pw", "web")).toEqual({ phone: "01234567890", password: "pw", client: "web" });
  });
});
