import { expect, test } from "bun:test";
import { cairoFace, cairoTextFamily, cairoTextStyle, containsJoinedArabic } from "../src/lib/typography";

test("static Cairo weights resolve without synthetic bold", () => {
  expect(cairoFace()).toBe("Cairo_400Regular");
  expect(cairoFace("500")).toBe("Cairo_500Medium");
  expect(cairoFace("600")).toBe("Cairo_600SemiBold");
  expect(cairoFace("bold")).toBe("Cairo_700Bold");
  expect(cairoFace("800")).toBe("Cairo_800ExtraBold");
  expect(cairoFace("900")).toBe("Cairo_900Black");
  expect(cairoTextFamily("System", "700")).toBe("Cairo_700Bold");
  expect(cairoTextFamily("Roboto", "500")).toBe("Cairo_500Medium");
  expect(cairoTextFamily("Cairo", "900")).toBe("Cairo_900Black");
  expect(cairoTextFamily("Cairo_600SemiBold", "normal")).toBe("Cairo_600SemiBold");
  expect(cairoTextFamily("MaterialCommunityIcons", "700")).toBeUndefined();
});

test("Arabic labels use natural joining without forced zero or positive tracking", () => {
  for (const text of ["استخدم موقعي الحالي", "عنوان جديد", "المحافظة والمنطقة", "متابعة لإتمام الطلب", "رقم الموبايل"]) {
    for (const tracking of [0, 0.1, 2]) {
      const original = { fontFamily: "System", fontWeight: "700", fontSize: 14, lineHeight: 20, letterSpacing: tracking, color: "brand" };
      const result = cairoTextStyle(original, text);
      expect(result["fontFamily"]).toBe("Cairo_700Bold");
      expect(result["fontWeight"]).toBe("normal");
      expect("letterSpacing" in result).toBe(false);
      expect(result["fontSize"]).toBe(14);
      expect(result["lineHeight"]).toBe(20);
      expect(original.letterSpacing).toBe(tracking);
    }
  }
});

test("Arabic nested labels join naturally regardless of interface language", () => {
  const children = ["موقعي ", { props: { children: ["الحالي", 1] } }];
  expect(containsJoinedArabic(children)).toBe(true);
  expect("letterSpacing" in cairoTextStyle({ letterSpacing: 2 }, children)).toBe(false);
});

test("English and numeric verification codes preserve intentional spacing", () => {
  for (const text of ["My current location", "123456", "١٢٣٤٥٦", "AHO"]) {
    expect(containsJoinedArabic(text)).toBe(false);
    expect(cairoTextStyle({ letterSpacing: 8 }, text)["letterSpacing"]).toBe(8);
  }
});

test("icon fonts are never rewritten even beside Arabic text", () => {
  const style = { fontFamily: "MaterialCommunityIcons", fontSize: 24, letterSpacing: 0 };
  expect(cairoTextStyle(style, "موقعي الحالي")).toBe(style);
});

test("native adapter removes flattened Arabic tracking for text and input placeholders", async () => {
  const source = await Bun.file(new URL("../src/lib/translate.ts", import.meta.url)).text();
  const start = source.indexOf("function withTypography(");
  const body = source.slice(start, source.indexOf("function trChildren", start));
  const transpiler = new Bun.Transpiler({ loader: "ts" });
  const adapter = new Function("StyleSheet", "cairoTextStyle", transpiler.transformSync(body) + "\nreturn withTypography;")(
    { flatten: (s: unknown) => Array.isArray(s) ? Object.assign({}, ...s) : s }, cairoTextStyle,
  );
  for (const props of [
    { children: "استخدم موقعي الحالي", style: [{ fontFamily: "Cairo_700Bold" }, { letterSpacing: 0.1 }] },
    { placeholder: "اسم مختصر", value: "", style: { letterSpacing: 0 } },
    { value: "المحافظة", style: { letterSpacing: 2 } },
  ]) {
    const result = adapter(props);
    expect(Array.isArray(result.style)).toBe(false);
    expect("letterSpacing" in result.style).toBe(false);
  }
});
