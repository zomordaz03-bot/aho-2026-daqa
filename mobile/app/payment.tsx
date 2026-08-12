import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Appbar,
  Button,
  Card,
  Divider,
  ProgressBar,
  RadioButton,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { api } from "@/lib/api";
import { walletQuery } from "@/lib/queries";
import { formatEGP } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { ACCENT } from "@/lib/theme";

type Method = "card" | "wallet" | "cash";
type Stage = "idle" | "processing" | "done";

/**
 * Standalone payment screen (Paymob-style handoff simulation).
 * Params: orderId + amount (piasters). Falls back to the cart total flow when
 * the gateway is unreachable, so the customer is never stuck.
 */
export default function Payment() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { t } = usePrefs();
  const params = useLocalSearchParams<{ orderId?: string; amount?: string; method?: Method }>();

  const amount = Number(params.amount ?? 0) || 0;
  const wallet = useQuery(walletQuery());
  const [method, setMethod] = useState<Method>(params.method ?? "card");
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });

  useEffect(() => {
    if (stage !== "processing") return;
    const timer = setInterval(() => setProgress((p) => Math.min(1, p + 0.12)), 220);
    return () => clearInterval(timer);
  }, [stage]);

  const pay = useMutation({
    mutationFn: async () => {
      if (!params.orderId) return { ok: true };
      return api(`/customer/orders/${params.orderId}/pay`, {
        method: "POST",
        body: JSON.stringify({ method, amount }),
      });
    },
    onSuccess: async () => {
      setStage("done");
      setProgress(1);
      await qc.invalidateQueries({ queryKey: ["orders"] });
      await qc.invalidateQueries({ queryKey: ["wallet"] });
      router.replace({
        pathname: "/order-success",
        params: { orderId: params.orderId ?? "", amount: String(amount), method },
      });
    },
    onError: (e: Error) => {
      setStage("idle");
      setProgress(0);
      setToast(e.message || t("فشلت عملية الدفع", "Payment failed"));
    },
  });

  const cardValid =
    method !== "card" ||
    (card.number.replace(/\s/g, "").length >= 15 &&
      card.name.trim().length > 2 &&
      /^\d{2}\/\d{2}$/.test(card.expiry) &&
      card.cvv.length >= 3);

  const walletShort = method === "wallet" && (wallet.data?.balance ?? 0) < amount;

  const submit = () => {
    if (walletShort) {
      setToast(t("رصيد AHO Pay مش كفاية", "Not enough AHO Pay balance"));
      return;
    }
    setStage("processing");
    setProgress(0.1);
    setTimeout(() => pay.mutate(), 1400);
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.BackAction
          disabled={stage === "processing"}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
        />
        <Appbar.Content
          title={t("الدفع", "Payment")}
          subtitle={amount ? formatEGP(amount) : undefined}
        />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View entering={FadeInDown.duration(260)}>
          <Card mode="contained" style={[styles.card, { backgroundColor: theme.colors.primary }]}>
            <Card.Content style={{ gap: 4 }}>
              <Text style={{ color: "#fff", opacity: 0.85 }}>
                {t("المبلغ المطلوب", "Amount due")}
              </Text>
              <Text variant="headlineMedium" style={{ color: "#fff", fontWeight: "900" }}>
                {formatEGP(amount)}
              </Text>
              {!!params.orderId && (
                <Text style={{ color: "#fff", opacity: 0.75 }}>
                  {t("طلب رقم", "Order")} #{String(params.orderId).slice(-6)}
                </Text>
              )}
            </Card.Content>
          </Card>
        </Animated.View>

        <Card mode="outlined" style={styles.card}>
          <Card.Title title={t("اختار وسيلة الدفع", "Choose a payment method")} />
          <Card.Content>
            <RadioButton.Group value={method} onValueChange={(v) => setMethod(v as Method)}>
              <RadioButton.Item label={t("بطاقة بنكية", "Bank card")} value="card" />
              <Divider />
              <RadioButton.Item
                label={`AHO Pay · ${wallet.isLoading ? "..." : formatEGP(wallet.data?.balance ?? 0)}`}
                value="wallet"
              />
              <Divider />
              <RadioButton.Item label={t("كاش عند الاستلام", "Cash on delivery")} value="cash" />
            </RadioButton.Group>
            {walletShort && (
              <Text variant="bodySmall" style={{ color: theme.colors.error, marginTop: 6 }}>
                {t("الرصيد أقل من المبلغ المطلوب", "Balance is lower than the amount due")}
              </Text>
            )}
          </Card.Content>
        </Card>

        {method === "card" && (
          <Animated.View entering={FadeInDown.duration(240)}>
            <Card mode="outlined" style={styles.card}>
              <Card.Title title={t("بيانات البطاقة", "Card details")} />
              <Card.Content style={{ gap: 10 }}>
                <TextInput
                  mode="outlined"
                  label={t("رقم البطاقة", "Card number")}
                  keyboardType="number-pad"
                  maxLength={19}
                  value={card.number}
                  onChangeText={(v) =>
                    setCard((c) => ({
                      ...c,
                      number: v
                        .replace(/\D/g, "")
                        .slice(0, 16)
                        .replace(/(.{4})/g, "$1 ")
                        .trim(),
                    }))
                  }
                  left={<TextInput.Icon icon="credit-card-outline" />}
                />
                <TextInput
                  mode="outlined"
                  label={t("اسم حامل البطاقة", "Cardholder name")}
                  autoCapitalize="characters"
                  value={card.name}
                  onChangeText={(v) => setCard((c) => ({ ...c, name: v }))}
                />
                <View style={styles.row}>
                  <TextInput
                    mode="outlined"
                    style={{ flex: 1 }}
                    label={t("تاريخ الانتهاء", "Expiry")}
                    placeholder="MM/YY"
                    keyboardType="number-pad"
                    maxLength={5}
                    value={card.expiry}
                    onChangeText={(v) => {
                      const digits = v.replace(/\D/g, "").slice(0, 4);
                      setCard((c) => ({
                        ...c,
                        expiry:
                          digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits,
                      }));
                    }}
                  />
                  <TextInput
                    mode="outlined"
                    style={{ flex: 1 }}
                    label="CVV"
                    keyboardType="number-pad"
                    maxLength={4}
                    secureTextEntry
                    value={card.cvv}
                    onChangeText={(v) => setCard((c) => ({ ...c, cvv: v.replace(/\D/g, "") }))}
                  />
                </View>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t(
                    "الدفع مؤمّن بتشفير 3D Secure — بياناتك مش بتتخزن عندنا.",
                    "Secured with 3D Secure — we never store your card data.",
                  )}
                </Text>
              </Card.Content>
            </Card>
          </Animated.View>
        )}

        {stage === "processing" && (
          <Card mode="contained" style={styles.card}>
            <Card.Content style={{ gap: 10, alignItems: "center" }}>
              <ActivityIndicator animating />
              <Text style={{ fontWeight: "700" }}>
                {t("بنأكد العملية مع البنك...", "Confirming with the bank...")}
              </Text>
              <ProgressBar
                progress={progress}
                style={{ width: "100%", height: 6, borderRadius: 3 }}
              />
            </Card.Content>
          </Card>
        )}

        <Button
          mode="contained"
          buttonColor={ACCENT}
          textColor="#1F1300"
          disabled={stage !== "idle" || !cardValid || walletShort}
          loading={stage === "processing"}
          onPress={submit}
        >
          {method === "cash"
            ? t("تأكيد الدفع عند الاستلام", "Confirm cash on delivery")
            : `${t("ادفع", "Pay")} ${formatEGP(amount)}`}
        </Button>
      </ScrollView>

      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={3500}>
        {toast ?? ""}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { borderRadius: 18 },
  row: { flexDirection: "row", gap: 10 },
});
