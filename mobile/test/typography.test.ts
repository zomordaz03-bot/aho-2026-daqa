import { expect, test } from "bun:test";
import { cairoFace, cairoTextFamily } from "../src/lib/typography";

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