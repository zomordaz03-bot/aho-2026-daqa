import { expect, test } from "bun:test";
import app from "../app.json";
import eas from "../eas.json";
test("OTA matches native fingerprints and does not delay startup", () => {
  expect(app.expo.runtimeVersion.policy).toBe("fingerprint");
  expect(app.expo.updates.enabled).toBe(true);
  expect(app.expo.updates.url).toBe(`https://u.expo.dev/${app.expo.extra.eas.projectId}`);
  expect(app.expo.updates.checkAutomatically).toBe("ON_LOAD");
  expect(app.expo.updates.fallbackToCacheTimeout).toBe(0);
});
test("test APK updates cannot reach production or TestFlight", () => {
  expect(eas.build.apk.channel).toBe("preview");
  expect(eas.build.preview.channel).toBe("preview");
  expect(eas.build.production.channel).toBe("production");
  expect(eas.build.testflight.channel).toBe("testflight");
});
