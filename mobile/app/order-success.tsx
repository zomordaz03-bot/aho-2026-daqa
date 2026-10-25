import { useEffect } from "react";
import { ScrollView, StyleSheet, Vibration, View } from "react-native";
import { Button, Card, Divider, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { formatEGP } from "@/lib/format";
import { pickupCode } from "@/lib/fulfillment";
import { useCart } from "@/lib/cart";
import { usePrefs } from "@/lib/prefs";
import { ACCENT } from "@/lib/theme";
import { BackButton } from "@/components/BackButton";

export default function OrderSuccess() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = usePrefs();
  const params = useLocalSearchParams<{ orderId?: string; amount?: string; method?: string; pickup?: string; code?: string; prescription?: string }>();
  const next = useCart();
  const pickup = params.pickup === "1";
  const prescriptionOnly = params.prescription === "1";
  const amount = Number(params.amount ?? 0) || 0;

  useEffect(() => {
    Vibration.vibrate(40);
  }, []);

  const methodLabel =
    params.method === "wallet"
      ? "AHO Pay"
      : params.method === "card"
        ? t("بطاقة بنكية", "Bank card")
        : t("كاش عند الاستلام", "Cash on delivery");

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ alignItems: "flex-start", paddingHorizontal: 8 }}><BackButton /></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View
          entering={ZoomIn.duration(420)}
          style={[styles.badge, { backgroundColor: theme.colors.primaryContainer }]}
        >
          <Text style={styles.check}>✅</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(140).duration(320)} style={{ gap: 6 }}>
          <Text variant="headlineSmall" style={styles.title}>
            {t("تم استلام طلبك!", "Your order is in!")}
          </Text>
          <Text style={[styles.sub, { color: theme.colors.onSurfaceVariant }]}>
            {prescriptionOnly ? t("الصيدلي بيراجع الروشتة وهيتواصل معاك لو محتاج توضيح.", "The pharmacist is reviewing your prescription and will contact you if needed.") : t(
              "المطعم بيراجع الطلب دلوقتي، وهنبعتلك إشعار أول ما يتقبل.",
              "The store is reviewing it now — we'll notify you once it's accepted.",
            )}
          </Text>
        </Animated.View>

        <Animated.View entering={FadeIn.delay(280)} style={{ width: "100%", maxWidth: 480 }}>
          <Card mode="outlined" style={styles.card}>
            <Card.Content style={{ gap: 8 }}>
              {!!params.orderId && (
                <Row
                  label={t("رقم الطلب", "Order number")}
                  value={`#${String(params.orderId).slice(-6)}`}
                />
              )}
              {prescriptionOnly && <Row label={t("الإجمالي", "Total")} value={t("بعد مراجعة الصيدلي", "After pharmacist review")} />}
              {amount > 0 && <Row label={t("الإجمالي", "Total")} value={formatEGP(amount)} />}
              <Row label={t("طريقة الدفع", "Payment method")} value={methodLabel} />
              <Divider style={{ marginVertical: 4 }} />
              {pickup ? (
                <>
                  <Row label={t("طريقة الاستلام", "Fulfillment")} value={t("استلم بنفسك", "Self pickup")} />
                  {!!params.orderId && (
                    <View style={[styles.code, { backgroundColor: theme.colors.primaryContainer }]}>
                      <Text style={{ color: theme.colors.onSurfaceVariant }}>{t("كود الاستلام — قوله للكاشير", "Pickup code — tell the cashier")}</Text>
                      <Text style={{ fontSize: 32, fontWeight: "900", letterSpacing: 8 }}>{params.code || pickupCode(String(params.orderId))}</Text>
                    </View>
                  )}
                </>
              ) : !prescriptionOnly ? (
                <Row
                  label={t("وقت التوصيل المتوقع", "Estimated delivery")}
                  value={`25–45 ${t("دقيقة", "min")}`}
                />
              ) : null}
            </Card.Content>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(360)} style={styles.actions}>
          {(next.lines.length > 0 || next.prescription) && (
            <Button mode="contained" icon="store-plus-outline" onPress={() => router.replace("/checkout")}>
              {`كمّل طلب «${next.storeName ?? "المتجر التاني"}»`}
            </Button>
          )}
          <Button
            mode="contained"
            buttonColor={ACCENT}
            textColor="#1F1300"
            disabled={!params.orderId}
            onPress={() => router.replace(`/order/${params.orderId}`)}
          >
            {pickup ? t("متابعة تجهيز الطلب", "Follow preparation") : t("تتبّع الطلب", "Track order")}
          </Button>
          <Button mode="contained-tonal" onPress={() => router.replace("/(tabs)/orders")}>
            {t("طلباتي", "My orders")}
          </Button>
          <Button onPress={() => router.replace("/(tabs)/home")}>
            {t("رجوع للرئيسية", "Back to home")}
          </Button>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Text style={{ color: theme.colors.onSurfaceVariant }}>{label}</Text>
      <Text style={{ fontWeight: "800" }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 16 },
  badge: {
    width: 108,
    height: 108,
    borderRadius: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  check: { fontSize: 52 },
  title: { fontWeight: "900", textAlign: "center" },
  sub: { textAlign: "center", maxWidth: 420 },
  card: { borderRadius: 18, width: "100%" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  code: { alignItems: "center", gap: 4, borderRadius: 14, padding: 12, marginTop: 4 },
  actions: { width: "100%", maxWidth: 480, gap: 8 },
});
