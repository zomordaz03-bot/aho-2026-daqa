import { expect, test } from "bun:test";
import config from "../app.json";
const { forceStartupDirection, forceIosStartupDirection } = require("../plugins/withFixedDirection");

test("clean native builds enable fixed direction plugin", () => {
  expect(config.expo.plugins).toContain("./plugins/withFixedDirection");
});
for (const language of ["kt", "java"]) {
  test(`native ${language} seeds RTL once before startup and keeps a saved English LTR`, () => {
    const source = language === "kt"
      ? "override fun onCreate() {\n    super.onCreate()\n}"
      : "public void onCreate() {\n    super.onCreate();\n}";
    const result: string = forceStartupDirection(source, language);
    expect(result).toContain("allowRTL(this, true)");
    expect(result).toContain("forceRTL(this, true)");
    expect(result.indexOf("forceRTL(this, true)")).toBeLessThan(result.indexOf("super.onCreate()"));
    // Only when no direction was saved yet, so switching to English survives restarts.
    expect(result).toContain('.contains("RCTI18nUtil_forceRTL")');
    expect(result.indexOf("contains(")).toBeLessThan(result.indexOf("forceRTL(this, true)"));
    expect(forceStartupDirection(result, language)).toBe(result);
  });
}
test("iOS seeds RTL before React Native starts, only when no direction is saved", () => {
  const source = '#import "AppDelegate.h"\n\n@implementation AppDelegate\n- (BOOL)application {\n  return [super application:application didFinishLaunchingWithOptions:launchOptions];\n}\n';
  const result: string = forceIosStartupDirection(source, "objcpp");
  expect(result).toContain("#import <React/RCTI18nUtil.h>");
  expect(result.indexOf("forceRTL:YES")).toBeLessThan(result.indexOf("return [super application"));
  expect(result).toContain('objectForKey:@"RCTI18nUtil_forceRTL"] == nil');
  expect(forceIosStartupDirection(result, "objcpp")).toBe(result);
});
test("native builds patched by the old always-RTL plugin are upgraded", () => {
  const old = "override fun onCreate() {\n    // AHO fixed layout direction\n    I18nUtil.getInstance().forceRTL(this, true)\n    super.onCreate()\n}";
  const result: string = forceStartupDirection(old, "kt");
  expect(result).not.toContain("AHO fixed layout direction");
  expect(result.match(/forceRTL\(this, true\)/g)?.length).toBe(1);
  expect(result).toContain("contains(");
});
