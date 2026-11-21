import { View, StyleSheet } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { usePrefs } from "@/lib/prefs";

export function EmptyBasket({ icon = "shopping-outline", title, body }: { icon?: string; title?: string; body?: string } = {}) {
  const { colors } = useTheme();
  const { t } = usePrefs();
  const router = useRouter();
  return (
    <View style={styles.content}>
      <View style={[styles.art, { backgroundColor: colors.primary }]}>
        <MaterialCommunityIcons name={icon as "shopping-outline"} size={76} color={colors.secondary} />
        <View style={[styles.plus, { backgroundColor: colors.secondary }]}><MaterialCommunityIcons name="plus" size={24} color={colors.onSecondary} /></View>
      </View>
      <Text variant="headlineSmall" style={styles.center}>{title ?? t("نبدأ بأول حاجة؟", "What’s first in your basket?")}</Text>
      <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>{body ?? t("اختار حاجة تحبها من المتاجر القريبة منك.", "Pick something you love from nearby stores.")}</Text>
      <Button mode="contained" buttonColor={colors.secondary} textColor={colors.onSecondary} icon={({ size, color }) => <MaterialCommunityIcons name="storefront-outline" size={size} color={color} />} onPress={() => router.replace("/(tabs)/home")} contentStyle={{ minHeight: 50 }} style={styles.button}>{t("تصفح المتاجر", "Browse stores")}</Button>
      <View style={[styles.categories, { borderTopColor: colors.outlineVariant }]}>
        {([
          ["silverware-fork-knife", "مطاعم", "Restaurants", "restaurant"],
          ["basket-outline", "ماركت", "Market", "grocery"],
          ["medical-bag", "صيدليات", "Pharmacies", "pharmacy"],
        ] as const).map(([icon, ar, en, type]) => <Button key={ar} compact mode="text" icon={({ size, color }) => <MaterialCommunityIcons name={icon} size={size} color={color} />} onPress={() => router.push({ pathname: "/restaurants", params: { type, title: t(ar, en) } })} style={styles.category}>{t(ar, en)}</Button>)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 24, paddingVertical: 32, gap: 14, width: "100%", maxWidth: 560, alignSelf: "center" },
  art: { width: 144, height: 144, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  plus: { position: "absolute", bottom: 12, end: 8, width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  center: { textAlign: "center", width: "100%" },
  button: { borderRadius: 8, width: "100%", maxWidth: 320, marginTop: 12 },
  categories: { width: "100%", flexDirection: "row", flexWrap: "wrap", justifyContent: "center", borderTopWidth: 1, marginTop: 24, paddingTop: 16 },
  category: { flexShrink: 1 },
});