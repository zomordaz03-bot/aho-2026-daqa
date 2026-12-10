import { brandWash } from "./brand-colors";
import { I18nManager } from "react-native";
import { CAIRO } from "./typography";

/** Unified 4pt spacing scale used across Home and its shared components. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 16,
  section: 24,
} as const;

/** Unified corner radii: 12 buttons/badges, 16 cards/posters, 24 sheets/modals. */
export const radii = {
  button: 12,
  badge: 12,
  card: 16,
  poster: 16,
  sheet: 24,
  modal: 24,
  pill: 999,
} as const;

/** Two elevation levels only: subtle for cards, clearer for floating nav & raised Home. */
export const elevation = {
  card: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  floating: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
} as const;

/** Typography scale for Home (lineHeight ≈ 1.5× fontSize, static Cairo faces). */
export const typeScale = {
  screenTitle: { fontFamily: CAIRO.bold, fontSize: 22, lineHeight: 33 },
  sectionTitle: { fontFamily: CAIRO.semibold, fontSize: 18, lineHeight: 27 },
  storeName: { fontFamily: CAIRO.semibold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: CAIRO.regular, fontSize: 14, lineHeight: 21 },
  caption: { fontFamily: CAIRO.regular, fontSize: 12, lineHeight: 18 },
} as const;

/** Two icon sizes: 24 for navigation, 16 inside cards and inline text. */
export const iconSize = {
  nav: 24,
  inline: 16,
} as const;

/** Motion timings kept in the 150–250ms range with native-driver transforms/opacity. */
export const motion = {
  press: 150,
  fade: 220,
  pressScale: 0.98,
} as const;

/** Minimum accessible touch target (44×44). */
export const TAP_TARGET = 44;

/** Surface & status palette for light and dark themes. */
export function semanticColors(dark: boolean) {
  return dark
    ? {
        screenBg: "#0B1220",
        cardBg: "#111A2B",
        successBg: "#123524",
        successText: "#4ADE80",
        closedBg: "#1E293B",
        closedText: "#CBD5E1",
        errorBg: "#3B1518",
        errorText: "#F87171",
      }
    : {
        screenBg: brandWash(0.035),
        cardBg: "#FFFFFF",
        successBg: "#E8F7EE",
        successText: "#15803D",
        closedBg: brandWash(0.07),
        closedText: "#475569",
        errorBg: "#FEE2E2",
        errorText: "#DC2626",
      };
}

/**
 * Text alignment under the app's fixed-RTL layout:
 * In React Native RTL, "left" renders at visual right (start) and "right" renders at visual left (end).
 */
export function textStartAlign(language: "ar" | "en", nativeRTL = I18nManager.isRTL): "left" | "right" {
  if (nativeRTL) return language === "en" ? "right" : "left";
  return language === "ar" ? "right" : "left";
}