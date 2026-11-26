import { expect, test } from "bun:test";
import config from "../app.json";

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