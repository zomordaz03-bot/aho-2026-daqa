import { expect, test } from "bun:test";
import config from "../eas.json";

test("test Android profile produces an APK", () => {
  expect(config.build.apk.android.buildType).toBe("apk");
});
test("store Android profile produces a genuine AAB", () => {
  expect(config.build.production.android.buildType).toBe("app-bundle");
});