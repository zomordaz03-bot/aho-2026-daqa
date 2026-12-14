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


// Detect joined Arabic letters, not Arabic-Indic OTP digits or punctuation.
const JOINED_ARABIC = /[\u0620-\u064A\u066E-\u06D3\u0750-\u077F\u0870-\u088F\u08A0-\u08C9\uFB50-\uFDFF\uFE70-\uFEFC]/;

export function containsJoinedArabic(value: unknown): boolean {
  if (typeof value === "string") return JOINED_ARABIC.test(value);
  if (Array.isArray(value)) return value.some(containsJoinedArabic);
  if (value && typeof value === "object" && "props" in value) {
    const props = value.props;
    return Boolean(props && typeof props === "object" && "children" in props && containsJoinedArabic(props.children));
  }
  return false;
}

/** Keep native Arabic shaping natural: omit tracking, rather than writing an NSKern override (even zero). */
export function cairoTextStyle(style: Record<string, unknown>, content: unknown): Record<string, unknown> {
  const family = cairoTextFamily(
    typeof style["fontFamily"] === "string" ? style["fontFamily"] : undefined,
    typeof style["fontWeight"] === "string" || typeof style["fontWeight"] === "number" ? style["fontWeight"] : undefined,
  );
  if (!family) return style; // Icon/custom fonts must stay untouched.
  const result = { ...style, fontFamily: family, fontWeight: "normal" } as Record<string, unknown>;
  if (containsJoinedArabic(content)) delete result["letterSpacing"];
  return result;
}
