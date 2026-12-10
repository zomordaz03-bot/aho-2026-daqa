import { expect, test } from "bun:test";
import config from "../app.json";
const { forceStartupDirection, forceIosStartupDirection } = require("../plugins/withFixedDirection");

test("clean native builds enable fixed direction plugin", () => {
  expect(config.expo.plugins).toContain("./plugins/withFixedDirection");
});
for (const language of ["kt", "java"]) {
  test(`native ${language} forces RTL before application startup`, () => {
    const source = language === "kt"
      ? "override fun onCreate() {\n    super.onCreate()\n}"
      : "public void onCreate() {\n    super.onCreate();\n}";
    const result: string = forceStartupDirection(source, language);
    expect(result).toContain("allowRTL(this, true)");
    expect(result).toContain("forceRTL(this, true)");
    expect(result.indexOf("forceRTL(this, true)")).toBeLessThan(result.indexOf("super.onCreate()"));
    expect(forceStartupDirection(result, language)).toBe(result);
  });
}
test("iOS forces RTL before React Native starts so first launch is never LTR", () => {
  const source = '#import "AppDelegate.h"\n\n@implementation AppDelegate\n- (BOOL)application {\n  return [super application:application didFinishLaunchingWithOptions:launchOptions];\n}\n';
  const result: string = forceIosStartupDirection(source, "objcpp");
  expect(result).toContain("#import <React/RCTI18nUtil.h>");
  expect(result.indexOf("forceRTL:YES")).toBeLessThan(result.indexOf("return [super application"));
  expect(forceIosStartupDirection(result, "objcpp")).toBe(result);
});
