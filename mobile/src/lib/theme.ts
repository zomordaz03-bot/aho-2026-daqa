import { configureFonts, MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";

export const BRAND = "#0643A5";
export const ACCENT = "#FFD43B";
export const BRAND_ON = "#FFFFFF";
export const ACCENT_ON = "#082B64";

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
const fonts = configureFonts({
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

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: radius.md,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: BRAND,
    onPrimary: "#FFFFFF",
    primaryContainer: "#DBEAFE",
    onPrimaryContainer: "#0B2A73",
    secondary: ACCENT,
    onSecondary: ACCENT_ON,
    secondaryContainer: "#FEF3C7",
    onSecondaryContainer: "#5A3B00",
    tertiary: "#0F766E",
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
  roundness: radius.md,
  fonts,
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#7CA0FF",
    onPrimary: "#06142F",
    primaryContainer: "#123067",
    onPrimaryContainer: "#DBEAFE",
    secondary: ACCENT,
    onSecondary: ACCENT_ON,
    secondaryContainer: "#5A3B00",
    onSecondaryContainer: "#FEF3C7",
    tertiary: "#5EEAD4",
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
