import { expect, test } from "bun:test";
import config from "../app.json";
const { forceStartupDirection } = require("../plugins/withFixedDirection");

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