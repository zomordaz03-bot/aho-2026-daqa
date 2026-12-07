export const CAIRO = {
  regular: "Cairo_400Regular",
  semibold: "Cairo_600SemiBold",
  bold: "Cairo_700Bold",
  heavy: "Cairo_800ExtraBold",
} as const;

/** Separate static faces avoid Android/iOS synthetic bold differences. */
export function cairoFace(weight?: string | number) {
  if (weight === "bold") return CAIRO.bold;
  const numeric = Number(weight);
  if (numeric >= 800) return CAIRO.heavy;
  if (numeric >= 700) return CAIRO.bold;
  if (numeric >= 500) return CAIRO.semibold;
  return CAIRO.regular;
}

export function fixedTabRow(nativeRTL: boolean): "row" | "row-reverse" {
  // Yoga already reverses a row in native RTL; reversing twice puts Home left.
  return nativeRTL ? "row" : "row-reverse";
}