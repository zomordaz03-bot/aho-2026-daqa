import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Appbar, Card, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { APP_CATEGORIES } from "@/lib/queries";
import { usePrefs } from "@/lib/prefs";

export default function Categories() {
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = usePrefs();
  const { width } = useWindowDimensions();
  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const gap = 12;
  const cardWidth = (Math.min(width, 1100) - 32 - gap * (columns - 1)) / columns;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.Action icon="arrow-right" accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
        />
        <Appbar.Content title={t("الأقسام", "Categories")} />
        <Appbar.Action icon="magnify" onPress={() => router.push("/(tabs)/search")} />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {t("اختار القسم اللي نفسك فيه دلوقتي", "Pick what you're craving right now")}
        </Text>

        <View style={[styles.grid, { gap }]}>
          {APP_CATEGORIES.map((c, i) => (
            <Animated.View key={c.id} entering={FadeInDown.delay(i * 40).duration(280)}>
              <Card
                mode="outlined"
                style={{ width: cardWidth, borderRadius: 18 }}
                onPress={() =>
                  router.push({
                    pathname: "/restaurants",
                    params: {
                      category: c.id,
                      type: c.type,
                      title: language === "ar" ? c.name : c.nameEn,
                    },
                  })
                }
              >
                <Card.Content style={styles.cardContent}>
                  <View
                    style={[styles.emojiWrap, { backgroundColor: theme.colors.primaryContainer }]}
                  >
                    <Text style={styles.emoji}>{c.emoji}</Text>
                  </View>
                  <Text variant="titleSmall" style={{ fontWeight: "800", textAlign: "center" }}>
                    {language === "ar" ? c.name : c.nameEn}
                  </Text>
                </Card.Content>
              </Card>
            </Animated.View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cardContent: { alignItems: "center", gap: 10, paddingVertical: 16 },
  emojiWrap: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 30 },
});
