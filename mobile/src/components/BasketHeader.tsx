import { View, StyleSheet } from "react-native";
import { IconButton, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { usePrefs } from "@/lib/prefs";
import { BackButton } from "@/components/BackButton";
import { ACCENT, BRAND, BRAND_ON } from "@/lib/theme";
import { AhoLogo } from "@/components/AhoLogo";

export function BasketHeader({ count = 0, stores = 0, title, subtitle }: { count?: number; stores?: number; title?: string; subtitle?: string }) {
  const { colors } = useTheme();
  const router = useRouter();
  const { t } = usePrefs();
  return (
    <SafeAreaView edges={["top"]} style={{ backgroundColor: BRAND }}>
      <View style={[styles.bar, { borderBottomColor: ACCENT }]}>
        <BackButton color={BRAND_ON} />
        <AhoLogo size={48} />
        <View style={styles.title}>
          <Text variant="titleLarge" numberOfLines={1} style={{ color: BRAND_ON, fontWeight: "800" }}>{title ?? t("سلتك", "Your basket")}</Text>
          <Text variant="bodySmall" numberOfLines={1} style={{ color: ACCENT }}>{subtitle ?? (count ? t(`${count} قطعة · ${stores} متجر`, `${count} items · ${stores} stores`) : "AHO · All Home Orders")}</Text>
        </View>
        <IconButton icon={({ size, color }) => <MaterialCommunityIcons name="bell-outline" size={size} color={color} />} iconColor="#fff" accessibilityLabel={t("الإشعارات", "Notifications")} onPress={() => router.push("/notifications")} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, paddingVertical: 12, borderBottomWidth: 3 },
  title: { flex: 1, minWidth: 0, gap: 2, alignItems: "flex-start" },
});