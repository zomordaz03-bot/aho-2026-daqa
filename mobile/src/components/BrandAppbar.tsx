import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { Appbar, ThemeProvider, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ACCENT, BRAND, BRAND_ON } from "@/lib/theme";

/** Shared top bar for every inner screen: AHO blue with the yellow underline, same as basket/orders. */
export function BrandAppbar({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const brandTheme = {
    ...theme,
    colors: { ...theme.colors, onSurface: BRAND_ON, onSurfaceVariant: BRAND_ON, surface: BRAND, primary: ACCENT },
  };
  return (
    <ThemeProvider theme={brandTheme}>
      <Appbar.Header mode="small" statusBarHeight={insets.top} theme={brandTheme} style={styles.bar}>
        {children}
      </Appbar.Header>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: BRAND, borderBottomWidth: 3, borderBottomColor: ACCENT, elevation: 0 },
});
