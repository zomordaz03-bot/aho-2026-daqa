import { configureFonts, MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";
import { cairoFace } from "./typography";

import { BRAND, ACCENT, BRAND_ON, ACCENT_ON, BRAND_CONTAINER, BRAND_CONTAINER_ON, ACCENT_CONTAINER, ACCENT_CONTAINER_ON, brandWash } from "./brand-colors";
export { BRAND, ACCENT, BRAND_ON, ACCENT_ON, BRAND_CONTAINER, BRAND_CONTAINER_ON, ACCENT_CONTAINER, ACCENT_CONTAINER_ON, brandTint, brandWash } from "./brand-colors";
import { elevation, radii, semanticColors, space, TAP_TARGET } from "./design-tokens";

/** Destructive actions (cancel, delete) use one red everywhere — never the theme default. */
export const DANGER = "#DC2626";
export const SERVICE_OPEN = "#16A34A";
export const SERVICE_CLOSED = DANGER;

/** 4pt spacing scale — every screen uses these instead of magic numbers. */
export const spacing = {
  xs: space.xs,
  sm: space.sm,
  md: space.md,
  lg: space.lg,
  xl: space.xl,
  xxl: space.xxl,
} as const;

/** Corner radii: cards/sheets stay visually consistent across screens. */
export const radius = {
  sm: 8,
  md: radii.button,
  lg: radii.card,
  xl: radii.sheet,
  pill: radii.pill,
} as const;

/** Minimum touch target (WCAG 2.5.5 / Apple HIG). */
export const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 } as const;
export const TAP_MIN = TAP_TARGET;

/**
 * Arabic reads better with slightly heavier headings and a touch more line
 * height, so titles/labels get a weight bump over the MD3 defaults.
 */
const base = MD3LightTheme.fonts;
const weightedFonts = configureFonts({
  config: {
    displaySmall: { ...base.displaySmall, fontWeight: "800" },
    headlineMedium: { ...base.headlineMedium, fontWeight: "800" },
    headlineSmall: { ...base.headlineSmall, fontWeight: "800" },
    titleLarge: { ...base.titleLarge, fontWeight: "800" },
    titleMedium: { ...base.titleMedium, fontWeight: "700" },
    titleSmall: { ...base.titleSmall, fontWeight: "700" },
    labelLarge: { ...base.labelLarge, fontWeight: "700" },
    bodyLarge: { ...base.bodyLarge, lineHeight: 26 },
    bodyMedium: { ...base.bodyMedium, lineHeight: 22 },
    bodySmall: { ...base.bodySmall, lineHeight: 19 },
  },
});
const fonts = configureFonts({
  config: Object.fromEntries(Object.entries(weightedFonts).map(([key, value]) => [key, {
    ...value,
    fontFamily: cairoFace(value.fontWeight),
    fontWeight: "normal",
    letterSpacing: 0,
  }])),
});

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  // Paper multiplies this value; it is not a pixel radius.
  roundness: 4,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: BRAND,
    onPrimary: BRAND_ON,
    primaryContainer: BRAND_CONTAINER,
    onPrimaryContainer: BRAND_CONTAINER_ON,
    secondary: ACCENT,
    onSecondary: ACCENT_ON,
    secondaryContainer: ACCENT_CONTAINER,
    onSecondaryContainer: ACCENT_CONTAINER_ON,
    tertiary: BRAND,
    onTertiary: BRAND_ON,
    tertiaryContainer: BRAND_CONTAINER,
    onTertiaryContainer: BRAND_CONTAINER_ON,
    background: semanticColors(false).screenBg,
    surface: semanticColors(false).cardBg,
    surfaceVariant: brandWash(0.06),
    onSurfaceVariant: "#475569",
    outline: brandWash(0.22),
    outlineVariant: brandWash(0.1),
    error: DANGER,
    elevation: { ...MD3LightTheme.colors.elevation, level1: brandWash(0.02), level2: brandWash(0.035), level3: brandWash(0.05) },
    // Elevated surfaces (dialogs, menus) are tinted with surfaceTint, not primary.
    // Left at Paper's purple default it made every dialog lavender — keep it AHO blue.
    // @ts-expect-error Paper reads surfaceTint at runtime; missing from MD3Colors typings.
    surfaceTint: BRAND,
  },
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  roundness: 4,
  fonts,
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#7CA0FF",
    onPrimary: "#06142F",
    primaryContainer: "#002579",
    onPrimaryContainer: BRAND_CONTAINER,
    secondary: ACCENT,
    onSecondary: ACCENT_ON,
    secondaryContainer: ACCENT_CONTAINER_ON,
    onSecondaryContainer: ACCENT_CONTAINER,
    tertiary: "#7CA0FF",
    onTertiary: "#06142F",
    tertiaryContainer: "#002579",
    onTertiaryContainer: BRAND_CONTAINER,
    background: "#0B1220",
    surface: "#111A2B",
    surfaceVariant: "#1B2740",
    onSurfaceVariant: "#A8B6CE",
    outline: "#33415C",
    outlineVariant: "#22304C",
    error: "#F87171",
    // @ts-expect-error Paper reads surfaceTint at runtime; missing from MD3Colors typings.
    surfaceTint: "#7CA0FF",
  },
};

/** Consistent elevation for custom (non-Paper) surfaces. */
export const shadow = {
  card: elevation.card,
  floating: elevation.floating,
} as const;
