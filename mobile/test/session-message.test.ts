import { describe, expect, it } from "bun:test";
import { ApiError, auth } from "../src/lib/api";
import { describeError } from "../src/lib/errors";

describe("signed-in customers never see 'session ended' for a screen error", () => {
  it("a 401 while still logged in shows a retry message, not session ended", () => {
    auth.set({ accessToken: "a.b.c", refreshToken: "r" });
    const e = describeError(new ApiError("x", 401));
    expect(e.message).not.toContain("الجلسة انتهت");
    expect(e.retryable).toBe(true);
    auth.clear();
  });
  it("a 401 after logout still asks to log in", () => {
    auth.clear();
    expect(describeError(new ApiError("x", 401)).message).toContain("الجلسة انتهت");
  });
  it("a 403 is not reported as an ended session", () => {
    auth.set({ accessToken: "a.b.c", refreshToken: "r" });
    expect(describeError(new ApiError("forbidden", 403)).message).not.toContain("الجلسة انتهت");
    auth.clear();
  });
});
