import { configureFonts, MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";
import { cairoFace } from "./typography";

import { BRAND, ACCENT, BRAND_ON, ACCENT_ON, BRAND_CONTAINER, BRAND_CONTAINER_ON, ACCENT_CONTAINER, ACCENT_CONTAINER_ON } from "./brand-colors";
export { BRAND, ACCENT, BRAND_ON, ACCENT_ON, BRAND_CONTAINER, BRAND_CONTAINER_ON, ACCENT_CONTAINER, ACCENT_CONTAINER_ON, brandTint } from "./brand-colors";

/** Destructive actions (cancel, delete) use one red everywhere — never the theme default. */
export const DANGER = "#DC2626";
export const SERVICE_OPEN = "#16A34A";
export const SERVICE_CLOSED = DANGER;

/** 4pt spacing scale — every screen uses these instead of magic numbers. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Corner radii: cards/sheets stay visually consistent across screens. */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Minimum touch target (WCAG 2.5.5 / Apple HIG). */
export const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 } as const;
export const TAP_MIN = 44;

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
    background: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceVariant: "#EEF2F7",
    onSurfaceVariant: "#475569",
    outline: "#CBD5E1",
    outlineVariant: "#E2E8F0",
    error: DANGER,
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
  card: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;
