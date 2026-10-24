import { View, StyleSheet } from "react-native";
import { IconButton, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { usePrefs } from "@/lib/prefs";

export function BasketHeader({ count, stores }: { count: number; stores: number }) {
  const { colors } = useTheme();
  const router = useRouter();
  const { t } = usePrefs();
  return (
    <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.surface }}>
      <View style={[styles.bar, { borderBottomColor: colors.outlineVariant }]}>
        <IconButton icon={({ size, color }) => <MaterialCommunityIcons name="arrow-right" size={size} color={color} />} iconColor={colors.onSurface} accessibilityLabel={t("رجوع", "Back")} onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)/home")} />
        <View style={styles.title}>
          <Text variant="titleLarge" numberOfLines={1}>{t("سلتك", "Your basket")}</Text>
          <Text variant="bodySmall" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>{count ? t(`${count} قطعة · ${stores} متجر`, `${count} items · ${stores} stores`) : "AHO · All Home Orders"}</Text>
        </View>
        <IconButton icon={({ size, color }) => <MaterialCommunityIcons name="bell-outline" size={size} color={color} />} iconColor={colors.onSurface} accessibilityLabel={t("الإشعارات", "Notifications")} onPress={() => router.push("/notifications")} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: 1 },
  title: { flex: 1, minWidth: 0, gap: 2, alignItems: "flex-start" },
});