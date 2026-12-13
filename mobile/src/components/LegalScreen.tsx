import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { BrandAppbar } from "@/components/BrandAppbar";
import { Appbar, Card, Divider, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { usePrefs } from "@/lib/prefs";
import { BackButton } from "@/components/BackButton";

export type LegalSection = { ar: { h: string; b: string }; en: { h: string; b: string } };

/** Shared reader layout for Privacy / Terms — bilingual, RTL-aware, scrollable. */
export function LegalScreen({
  title,
  updated,
  intro,
  sections,
  officialUrl,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
  /** النسخة الرسمية المنشورة على موقع أهوه — بتظهر كزر في آخر الصفحة. */
  officialUrl?: string;
}) {
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = usePrefs();

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
      <BrandAppbar>
        <BackButton />
        <Appbar.Content title={title} />
      </BrandAppbar>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t("آخر تحديث", "Last updated")}: {updated}
          </Text>
          <Text variant="bodyMedium">{intro}</Text>
        </View>

        {sections.map((s, i) => {
          const copy = language === "ar" ? s.ar : s.en;
          return (
            <Animated.View key={copy.h} entering={FadeInDown.delay(i * 50).duration(260)}>
              <Card mode="outlined" style={styles.card}>
                <Card.Content style={{ gap: 6 }}>
                  <Text variant="titleSmall" style={{ fontWeight: "800" }}>
                    {i + 1}. {copy.h}
                  </Text>
                  <Divider />
                  <Text style={{ color: theme.colors.onSurfaceVariant, lineHeight: 22 }}>
                    {copy.b}
                  </Text>
                </Card.Content>
              </Card>
            </Animated.View>
          );
        })}

        {officialUrl ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t("النسخة الرسمية على موقع أهوه", "Official copy on aho-eg.com")}
            onPress={() => router.push({ pathname: "/web", params: { url: officialUrl, title: t("أهوه", "AHO") } })}
            style={({ pressed }) => [
              styles.official,
              {
                backgroundColor: theme.colors.surfaceVariant,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="titleSmall" style={{ fontWeight: "800" }}>
                {t("النسخة الرسمية على موقع أهوه", "Official copy on aho-eg.com")}
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant, textAlign: "left", writingDirection: "ltr" }}
              >
                {officialUrl}
              </Text>
            </View>
            <Text
              variant="titleMedium"
              style={{ color: theme.colors.primary, fontWeight: "900" }}
              importantForAccessibility="no"
              accessibilityElementsHidden
            >
              ↗
            </Text>
          </Pressable>
        ) : null}

        <Text
          variant="bodySmall"
          style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}
        >
          AHO — All Home Orders · {t("كل محافظات مصر", "All Egypt")}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { borderRadius: 16 },
  official: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.12)",
    padding: 16,
  },
});
