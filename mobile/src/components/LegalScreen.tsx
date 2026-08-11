import { ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Card, Divider, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { usePrefs } from "@/lib/prefs";

export type LegalSection = { ar: { h: string; b: string }; en: { h: string; b: string } };

/** Shared reader layout for Privacy / Terms — bilingual, RTL-aware, scrollable. */
export function LegalScreen({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = usePrefs();

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.BackAction
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))}
        />
        <Appbar.Content title={title} />
      </Appbar.Header>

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

        <Text
          variant="bodySmall"
          style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}
        >
          AHO — All Home Order · {t("الدقهلية، مصر", "Dakahlia, Egypt")}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { borderRadius: 16 },
});
