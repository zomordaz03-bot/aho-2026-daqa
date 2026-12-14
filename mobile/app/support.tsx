import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { BrandAppbar } from "@/components/BrandAppbar";
import { Appbar, Button, Card, Divider, List, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { usePrefs } from "@/lib/prefs";

import { SUPPORT_CALL_URL, SUPPORT_EMAIL, SUPPORT_EMAIL_URL, SUPPORT_WHATSAPP_URL } from "@/lib/support-contact";
import { dirIcon } from "@/lib/direction";

const FAQ = [
  {
    ar: {
      q: "إمتى يوصل طلبي؟",
      a: "متوسط التوصيل في كل مصر من 25 لـ 45 دقيقة حسب المنطقة وزحمة المتجر.",
    },
    en: {
      q: "When will my order arrive?",
      a: "Average delivery inside Egypt is 25–45 minutes depending on your zone.",
    },
  },
  {
    ar: { q: "أقدر أدفع إزاي؟", a: "كاش عند الاستلام أو من رصيد AHO Pay، وقريباً الدفع بالبطاقة." },
    en: {
      q: "How can I pay?",
      a: "Cash on delivery or AHO Pay balance. Card payments are coming soon.",
    },
  },
  {
    ar: {
      q: "أقدر ألغي الطلب؟",
      a: "تقدر تلغي قبل ما المتجر يبدأ التحضير من صفحة تتبع الطلب أو بالاتصال بالدعم.",
    },
    en: {
      q: "Can I cancel an order?",
      a: "You can cancel before the store starts preparing, from the tracking screen or via support.",
    },
  },
  {
    ar: {
      q: "الطلب وصل ناقص، أعمل إيه؟",
      a: "كلّم الدعم خلال ساعة من الاستلام وهنراجع الطلب ونعوّضك في محفظتك.",
    },
    en: {
      q: "My order is missing items",
      a: "Contact support within an hour and we'll review and refund to your wallet.",
    },
  },
];

export default function Support() {
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = usePrefs();

  const open = (url: string) => Linking.openURL(url).catch(() => {});

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
      <BrandAppbar>
        <Appbar.Action icon={dirIcon("arrow-right")} accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))}
        />
        <Appbar.Content title={t("المساعدة والدعم", "Help & support")} />
      </BrandAppbar>

      <ScrollView contentContainerStyle={styles.content}>
        <Card
          mode="contained"
          style={{ backgroundColor: theme.colors.primaryContainer, borderRadius: 18 }}
        >
          <Card.Content style={{ gap: 6 }}>
            <Text variant="titleMedium" style={{ fontWeight: "800" }}>
              {t("خدمة عملاء AHO", "AHO customer care")}
            </Text>
            <Text variant="bodySmall">
              {t(
                "متاحين يومياً من 9 صباحاً لـ 2 بعد منتصف الليل.",
                "Available daily 9:00 AM – 2:00 AM.",
              )}
            </Text>
            <View style={styles.actions}>
              <Button mode="contained" icon="phone" onPress={() => open(SUPPORT_CALL_URL)}>
                {t("اتصل بنا", "Call us")}
              </Button>
              <Button mode="contained-tonal" icon="whatsapp" onPress={() => open(SUPPORT_WHATSAPP_URL)}>
                {t("واتساب", "WhatsApp")}
              </Button>
            </View>
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Section>
            <List.Subheader>{t("أسئلة شائعة", "FAQ")}</List.Subheader>
            {FAQ.map((item, i) => {
              const entry = language === "ar" ? item.ar : item.en;
              return (
                <View key={entry.q}>
                  {i > 0 && <Divider />}
                  <List.Accordion title={entry.q} titleNumberOfLines={2}>
                    <View style={{ paddingHorizontal: 18, paddingBottom: 12 }}>
                      <Text style={{ color: theme.colors.onSurfaceVariant }}>{entry.a}</Text>
                    </View>
                  </List.Accordion>
                </View>
              );
            })}
          </List.Section>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Item
            title={t("راسلنا بالبريد", "Email us")}
            description={SUPPORT_EMAIL}
            left={(p) => <List.Icon {...p} icon="email-outline" />}
            onPress={() => open(SUPPORT_EMAIL_URL)}
          />
          <Divider />
          <List.Item
            title={t("مشكلة في طلب معيّن", "Issue with an order")}
            description={t(
              "افتح الطلب واختار الإبلاغ عن مشكلة",
              "Open the order and report a problem",
            )}
            left={(p) => <List.Icon {...p} icon="receipt" />}
            onPress={() => router.push("/(tabs)/orders")}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  card: { borderRadius: 18, overflow: "hidden" },
  actions: { flexDirection: "row", gap: 10, marginTop: 8, flexWrap: "wrap" },
});
