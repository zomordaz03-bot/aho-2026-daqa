import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";

export const BRAND = "#1D4ED8";
export const ACCENT = "#F59E0B";

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 4,
  colors: {
    ...MD3LightTheme.colors,
    primary: BRAND,
    onPrimary: "#FFFFFF",
    primaryContainer: "#DBEAFE",
    onPrimaryContainer: "#0B2A73",
    secondary: ACCENT,
    onSecondary: "#3B2400",
    secondaryContainer: "#FEF3C7",
    onSecondaryContainer: "#5A3B00",
    background: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceVariant: "#EEF2F7",
    outline: "#CBD5E1",
    error: "#DC2626",
  },
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  roundness: 4,
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#7CA0FF",
    onPrimary: "#06142F",
    primaryContainer: "#123067",
    onPrimaryContainer: "#DBEAFE",
    secondary: ACCENT,
    onSecondary: "#3B2400",
    secondaryContainer: "#5A3B00",
    onSecondaryContainer: "#FEF3C7",
    background: "#0B1220",
    surface: "#111A2B",
    surfaceVariant: "#1B2740",
    outline: "#33415C",
    error: "#F87171",
  },
};
