import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gateDecision } from "../web-gate";

describe("customer app link association", () => {
  const entries = JSON.parse(readFileSync("public/.well-known/assetlinks.json", "utf8"));

  it("associates only the customer package", () => {
    expect(entries).toHaveLength(1);
    expect(entries[0].target.package_name).toBe("com.mohamedessa.aho");
    expect(entries[0].target.namespace).toBe("android_app");
    expect(entries[0].relation).toEqual(["delegate_permission/common.handle_all_urls"]);
  });

  it("includes the observed official association certificate", () => {
    expect(entries[0].target.sha256_cert_fingerprints).toContain("3E:4E:FD:F1:6A:7C:5E:25:5F:83:1E:4D:B8:FD:F9:24:55:7E:AB:CF:86:15:1A:EC:96:65:4E:61:F5:6D:8D:F4");
  });

  it("includes the certificate extracted from the actual 2.2.4 customer APK", () => {
    expect(entries[0].target.sha256_cert_fingerprints).toContain("DD:03:E4:B9:5A:73:41:E4:C8:3E:78:53:ED:3B:AC:D4:30:D8:05:36:F7:BE:4F:C7:20:90:6C:51:BF:60:1B:0A");
  });

  it("is not replaced by the public install page on production domains", () => {
    for (const origin of ["https://aho-server.online", "https://www.aho-server.online"]) {
      expect(gateDecision(new URL("/.well-known/assetlinks.json", origin))).toBe("pass");
    }
  });
});