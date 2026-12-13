import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { BrandAppbar } from "@/components/BrandAppbar";
import { Appbar, Card, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { MAIN_SECTIONS } from "@/lib/sections";
import { usePrefs } from "@/lib/prefs";
import { dirIcon } from "@/lib/direction";

export default function Categories() {
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = usePrefs();
  const { width } = useWindowDimensions();
  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const gap = 12;
  const cardWidth = (Math.min(width, 1100) - 32 - gap * (columns - 1)) / columns;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
      <BrandAppbar>
        <Appbar.Action icon={dirIcon("arrow-right")} accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
        />
        <Appbar.Content title={t("الأقسام", "Categories")} />
        <Appbar.Action icon="magnify" onPress={() => router.push("/(tabs)/search")} />
      </BrandAppbar>

      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {t("اختار القسم", "Pick a section")}
        </Text>

        <View style={[styles.grid, { gap }]}>
          {MAIN_SECTIONS.map((c) => (
            <View key={c.id} >
              <Card
                mode="contained"
                style={{ width: cardWidth, backgroundColor: theme.colors.background, borderRadius: 8 }}
                onPress={() =>
                  router.push({
                    pathname: "/restaurants",
                    params: {
                      type: c.type,
                      title: language === "ar" ? c.name : c.nameEn,
                    },
                  })
                }
              >
                <Image source={c.image} cachePolicy="memory-disk" style={{ width: "100%", aspectRatio: 1 }} contentFit="contain" transition={150} />
                <Card.Content style={styles.cardContent}>
                  <Text variant="titleMedium" style={{ fontWeight: "700", lineHeight: 30, textAlign: "center" }}>
                    {language === "ar" ? c.name : c.nameEn}
                  </Text>
                </Card.Content>
              </Card>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cardContent: { alignItems: "center", paddingVertical: 12 },
  emojiWrap: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 30 },
});
