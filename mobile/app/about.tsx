import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Button, Card, Divider, List, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { usePrefs } from "@/lib/prefs";
import { ACCENT } from "@/lib/theme";

export default function About() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = usePrefs();

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.Action icon="arrow-right" accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))}
        />
        <Appbar.Content title={t("عن التطبيق", "About AHO")} />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.content}>
        <Card mode="contained" style={{ backgroundColor: theme.colors.primary, borderRadius: 18 }}>
          <Card.Content style={{ gap: 8, paddingVertical: 20 }}>
            <Text
              variant="headlineSmall"
              style={{ color: theme.colors.onPrimary, fontWeight: "900" }}
            >
              AHO
            </Text>
            <Text style={{ color: ACCENT, fontWeight: "800" }}>All Home Orders</Text>
            <Text style={{ color: theme.colors.onPrimary, opacity: 0.9 }}>
              {t(
                "تطبيق توصيل بيغطي كل محافظات مصر — أكل، سوبر ماركت، صيدليات وكل اللي بيتك محتاجه لحد باب البيت.",
                "The first delivery app built in Egypt — food, groceries, pharmacies and everything your home needs.",
              )}
            </Text>
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Item
            title={t("الإصدار", "Version")}
            description="2.0.0 (native)"
            left={(p) => <List.Icon {...p} icon="cellphone-information" />}
          />
          <Divider />
          <List.Item
            title={t("سياسة الخصوصية", "Privacy policy")}
            left={(p) => <List.Icon {...p} icon="shield-lock-outline" />}
            right={(p) => <List.Icon {...p} icon="chevron-left" />}
            onPress={() =>
              Linking.openURL("https://aho-2026-daqa.lovable.app/privacy").catch(() => {})
            }
          />
          <Divider />
          <List.Item
            title={t("الشروط والأحكام", "Terms & conditions")}
            left={(p) => <List.Icon {...p} icon="file-document-outline" />}
            right={(p) => <List.Icon {...p} icon="chevron-left" />}
            onPress={() =>
              Linking.openURL("https://aho-2026-daqa.lovable.app/terms").catch(() => {})
            }
          />
          <Divider />
          <List.Item
            title={t("انضم كشريك", "Become a partner")}
            left={(p) => <List.Icon {...p} icon="storefront-outline" />}
            right={(p) => <List.Icon {...p} icon="chevron-left" />}
            onPress={() =>
              Linking.openURL("https://aho-2026-daqa.lovable.app/partner").catch(() => {})
            }
          />
        </Card>

        <View style={{ alignItems: "center" }}>
          <Button compact onPress={() => router.push("/support")}>
            {t("محتاج مساعدة؟", "Need help?")}
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  card: { borderRadius: 18, overflow: "hidden" },
});
