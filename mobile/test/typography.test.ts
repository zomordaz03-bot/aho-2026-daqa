import { expect, test } from "bun:test";
import { cairoFace } from "../src/lib/typography";

test("static Cairo weights resolve without synthetic bold", () => {
  expect(cairoFace()).toBe("Cairo_400Regular");
  expect(cairoFace("600")).toBe("Cairo_600SemiBold");
  expect(cairoFace("bold")).toBe("Cairo_700Bold");
  expect(cairoFace("800")).toBe("Cairo_800ExtraBold");
});