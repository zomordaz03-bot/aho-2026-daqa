import { MD3DarkTheme, MD3LightTheme } from "react-native-paper";

/** Semantic native theme; the host keeps RTL fixed independently of its translation language. */
const identity = { primary: "#003CDD", onPrimary: "#FFFFFF", secondary: "#FF9500", onSecondary: "#172033" };
export const commerceLightTheme = { ...MD3LightTheme, roundness: 2, colors: {
  ...MD3LightTheme.colors, ...identity, primaryContainer: "#E6EDFF", onPrimaryContainer: "#002579",
  secondaryContainer: "#FFF0DB", onSecondaryContainer: "#653600",
  background: "#F7F9FC", surface: "#FFFFFF", surfaceVariant: "#EDF1F7", onSurface: "#172033",
} };
export const commerceDarkTheme = { ...MD3DarkTheme, roundness: 2, colors: {
  ...MD3DarkTheme.colors, ...identity, primaryContainer: "#002579", onPrimaryContainer: "#E6EDFF",
  secondaryContainer: "#653600", onSecondaryContainer: "#FFF0DB",
} };