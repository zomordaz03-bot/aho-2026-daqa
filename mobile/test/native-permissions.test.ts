import { expect, test } from "bun:test";
import config from "../app.json";
import { WEBVIEW_SECURITY } from "../src/lib/webview-policy";
const { hardenManifest } = require("../plugins/withNativeSecurity");

test("Android blocks microphone recording even if a library adds it", () => {
  expect(config.expo.android.blockedPermissions).toContain("android.permission.RECORD_AUDIO");
  expect(config.expo.android.permissions.some((permission) => permission.includes("RECORD_AUDIO"))).toBe(false);
});

test("prescription photo picker does not request iOS microphone permission", () => {
  const picker = config.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === "expo-image-picker");
  if (!Array.isArray(picker) || typeof picker[1] !== "object" || picker[1] === null) {
    throw new Error("Missing image picker configuration");
  }
  expect("microphonePermission" in picker[1] && picker[1].microphonePermission).toBe(false);
});

test("customer app disables Android backups", () => {
  expect(config.expo.android.allowBackup).toBe(false);
});

test("iOS rejects arbitrary insecure connections", () => {
  expect(config.expo.ios.infoPlist.NSAppTransportSecurity.NSAllowsArbitraryLoads).toBe(false);
});

for (const permission of ["android.permission.SYSTEM_ALERT_WINDOW", "android.permission.ACTIVITY_RECOGNITION", "com.google.android.gms.permission.ACTIVITY_RECOGNITION", "android.permission.ACCESS_BACKGROUND_LOCATION", "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK"]) {
  test(`blocks unused permission ${permission}`, () => {
    expect(config.expo.android.blockedPermissions).toContain(permission);
  });
}

test("native crop activity is internal without disabling launcher or FCM", () => {
  const launcher = { $: { "android:name": ".MainActivity", "android:exported": "true" } };
  const receiver = { $: { "android:name": "FirebaseReceiver", "android:permission": "com.google.android.c2dm.permission.SEND", "android:exported": "true" } };
  const manifest = { application: [{ activity: [launcher, { $: { "android:name": "com.canhub.cropper.CropImageActivity", "android:exported": "true" } }], receiver: [receiver] }] };
  hardenManifest(manifest);
  hardenManifest(manifest);
  expect(manifest.application[0]?.activity).toHaveLength(2);
  expect(manifest.application[0]?.activity[1]?.$["android:exported"]).toBe("false");
  expect(launcher.$["android:exported"]).toBe("true");
  expect(receiver.$["android:permission"]).toBe("com.google.android.c2dm.permission.SEND");
});

test("native crop manifest override is added in clean builds", () => {
  const manifest = { application: [{}] };
  const hardened = hardenManifest(manifest);
  expect(hardened.application[0]?.activity[0]?.$["android:exported"]).toBe("false");
  expect(hardened.application[0]?.activity[0]?.$["tools:replace"]).toBe("android:exported");
});

test("embedded official pages explicitly disable remote debugging", () => {
  expect(WEBVIEW_SECURITY.webviewDebuggingEnabled).toBe(false);
});