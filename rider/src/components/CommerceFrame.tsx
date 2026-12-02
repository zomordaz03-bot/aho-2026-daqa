import type { ReactNode } from "react";
import { BackHandler, StyleSheet, View, ScrollView } from "react-native";
import { useEffect } from "react";
import { Appbar, Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function CommerceFrame({ title, onBack, children, footer }: {
  title: string; onBack: () => void; children: ReactNode; footer?: ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => { onBack(); return true; });
    return () => listener.remove();
  }, [onBack]);
  return <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
    <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
      <Appbar.Action icon="arrow-right" accessibilityLabel="رجوع" color={theme.colors.onPrimary} onPress={onBack} />
      <Appbar.Content title={title} color={theme.colors.onPrimary} titleStyle={styles.right} />
    </Appbar.Header>
    <View style={{ height: 3, backgroundColor: theme.colors.secondary }} />
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    {footer && <View style={[styles.footer, { paddingBottom: Math.max(16, insets.bottom), borderColor: theme.colors.outlineVariant, backgroundColor: theme.colors.surface }]}>{footer}</View>}
  </View>;
}
export function MoneyLine({ label, amount, prominent = false }: { label: string; amount: number | null; prominent?: boolean }) {
  return <View style={styles.line}><Text variant={prominent ? "titleMedium" : "bodyMedium"} style={styles.label}>{label}</Text>
    <Text variant={prominent ? "headlineSmall" : "titleMedium"}>{amount === null ? "غير محدد" : `${(amount / 100).toLocaleString("ar-EG", { maximumFractionDigits: 2 })} ج.م`}</Text></View>;
}
export const styles = StyleSheet.create({
  screen: { flex: 1, direction: "rtl" }, right: { textAlign: "right" },
  content: { padding: 20, gap: 18, flexGrow: 1, paddingBottom: 28 },
  footer: { padding: 16, gap: 10, borderTopWidth: 1 },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 7 },
  label: { flex: 1, textAlign: "right" }, section: { gap: 10 },
  heading: { textAlign: "right", fontWeight: "700" },
  note: { textAlign: "right", lineHeight: 24 },
  panel: { padding: 16, borderRadius: 8, gap: 8 },
  image: { width: 52, height: 52, borderRadius: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, borderBottomWidth: 1 },
  error: { textAlign: "right", lineHeight: 22 },
});