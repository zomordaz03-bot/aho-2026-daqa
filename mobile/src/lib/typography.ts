export const CAIRO = {
  regular: "Cairo_400Regular",
  medium: "Cairo_500Medium",
  semibold: "Cairo_600SemiBold",
  bold: "Cairo_700Bold",
  heavy: "Cairo_800ExtraBold",
  black: "Cairo_900Black",
} as const;

/** Separate static faces avoid Android/iOS synthetic bold differences. */
export function cairoFace(weight?: string | number) {
  if (weight === "bold") return CAIRO.bold;
  const numeric = Number(weight);
  if (numeric >= 900) return CAIRO.black;
  if (numeric >= 800) return CAIRO.heavy;
  if (numeric >= 700) return CAIRO.bold;
  if (numeric >= 600) return CAIRO.semibold;
  if (numeric >= 500) return CAIRO.medium;
  return CAIRO.regular;
}

/** Replace platform defaults, but never replace icon or intentional custom fonts. */
export function cairoTextFamily(family?: string, weight?: string | number): string | undefined {
  const isCairo = family === "Cairo" || family?.startsWith("Cairo_");
  const isSystem = !family || ["System", "system-ui", "sans-serif", "sans-serif-medium", "Roboto", "Helvetica", "Helvetica Neue"].includes(family);
  if (!isCairo && !isSystem) return undefined;
  if (weight != null && weight !== "normal") return cairoFace(weight);
  return isCairo && family !== "Cairo" ? family : cairoFace();
}
