import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Snackbar, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@/components/Icon";
import { claimPayment, createOrderPayment, fetchPaymentStatus, type EasyKashMethod } from "@/lib/easykash";
import { newPaymentRef } from "@/lib/checkout-total";
import { formatEGP } from "@/lib/format";
import { BRAND } from "@/lib/theme";

type Stage = "choose" | "opening" | "waiting" | "failed";

const METHODS: { id: EasyKashMethod; title: string; subtitle: string; icon: string }[] = [
  { id: "card", title: "بطاقة بنكية", subtitle: "فيزا / ماستركارد / ميزة", icon: "credit-card-outline" },
  { id: "mobile_wallet", title: "محفظة موبايل", subtitle: "فودافون كاش، اتصالات كاش، أورانج، وي باي", icon: "cellphone" },
  { id: "kiosk", title: "فوري / أمان", subtitle: "ادفع كاش في أقرب منفذ بكود الدفع", icon: "store-outline" },
];

/**
 * Online payment for a just-created order: opens the secure EasyKash page
 * (same gateway as the website), then waits for the confirmation and moves
 * to the success screen only after the payment is really completed.
 */
export default function Payment() {
  const c = useTheme().colors;
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ orderId?: string; amount?: string; reference?: string; pickup?: string }>();
  const orderId = String(params.orderId ?? "");
  const amount = Number(params.amount ?? 0) || 0;
  const reference = useRef(params.reference || newPaymentRef()).current;

  const [method, setMethod] = useState<EasyKashMethod>("card");
  const [stage, setStage] = useState<Stage>("choose");
  const [checking, setChecking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const gatewayUrl = useRef<string | null>(null);
  const finished = useRef(false);

  const done = useCallback(async () => {
    if (finished.current) return;
    finished.current = true;
    claimPayment(reference).catch(() => {});
    await qc.invalidateQueries({ queryKey: ["orders"] });
    router.replace({ pathname: "/order-success", params: { orderId, amount: String(amount), method: "card", pickup: params.pickup ?? "" } });
  }, [amount, orderId, params.pickup, qc, reference, router]);

  const check = useCallback(
    async (manual = false) => {
      if (!gatewayUrl.current || finished.current) return;
      setChecking(true);
      try {
        const { status } = await fetchPaymentStatus(reference);
        if (status === "paid" || status === "claimed") return void (await done());
        if (status === "failed") {
          setStage("failed");
          setToast("عملية الدفع لم تكتمل — جرّب تاني أو اختار وسيلة أخرى");
        } else if (manual) {
          setToast("لسه مستنيين تأكيد البوابة… لو دفعت استنى ثواني وجرّب تاني");
        }
      } catch (e) {
        if (manual) setToast((e as Error).message);
      } finally {
        setChecking(false);
      }
    },
    [done, reference],
  );

  // Back from the browser → check right away, then keep polling while waiting.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") check();
    });
    return () => sub.remove();
  }, [check]);
  useEffect(() => {
    if (stage !== "waiting") return;
    const t = setInterval(() => check(), 5000);
    return () => clearInterval(t);
  }, [stage, check]);

  const pay = async () => {
    if (!orderId) return setToast("رقم الطلب غير موجود");
    try {
      setStage("opening");
      if (!gatewayUrl.current) {
        const res = await createOrderPayment({ orderId, amountPiasters: amount, method, reference });
        gatewayUrl.current = res.redirectUrl;
      }
      await Linking.openURL(gatewayUrl.current);
      setStage("waiting");
    } catch (e) {
      setStage(gatewayUrl.current ? "waiting" : "choose");
      setToast((e as Error).message || "تعذر فتح صفحة الدفع");
    }
  };

  const later = () => router.replace(`/order/${orderId}`);
  const locked = Boolean(gatewayUrl.current);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <SafeAreaView edges={["top"]} style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pressable onPress={later} hitSlop={8} accessibilityRole="button" accessibilityLabel="رجوع">
            <MaterialCommunityIcons name="arrow-right" size={22} color="#fff" />
          </Pressable>
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>الدفع الإلكتروني</Text>
        </View>
        <Text style={styles.headerSub}>المبلغ المطلوب</Text>
        <Text style={styles.amount}>{formatEGP(amount)}</Text>
        {!!orderId && <Text style={styles.headerSub}>طلب #{orderId.slice(-6)}</Text>}
      </SafeAreaView>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: c.onSurface, textAlign: "left" }}>اختار وسيلة الدفع</Text>
        {METHODS.map((m) => {
          const active = method === m.id;
          return (
            <Pressable
              key={m.id}
              disabled={locked}
              onPress={() => setMethod(m.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active, disabled: locked }}
              style={[
                styles.option,
                active ? styles.optionActive : { borderColor: c.outlineVariant, backgroundColor: c.surface },
                locked && !active && { opacity: 0.5 },
              ]}
            >
              <MaterialCommunityIcons name={m.icon} size={22} color={BRAND} />
              <View style={{ flex: 1, alignItems: "flex-start" }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: c.onSurface }}>{m.title}</Text>
                <Text style={{ fontSize: 12, color: c.onSurfaceVariant, marginTop: 2 }}>{m.subtitle}</Text>
              </View>
              <MaterialCommunityIcons name={active ? "radiobox-marked" : "radiobox-blank"} size={20} color={active ? BRAND : c.onSurfaceVariant} />
            </Pressable>
          );
        })}

        <View style={[styles.note, { borderColor: c.outlineVariant }]}>
          <MaterialCommunityIcons name="shield-lock-outline" size={16} color="#059669" />
          <Text style={{ flex: 1, fontSize: 12, color: c.onSurfaceVariant, textAlign: "left" }}>
            هيتم تحويلك لصفحة الدفع الآمنة EasyKash. بعد الدفع ارجع للتطبيق وهنأكد طلبك تلقائيًا.
          </Text>
        </View>

        {stage === "waiting" && (
          <View style={[styles.note, { borderColor: BRAND, backgroundColor: "rgba(29,78,216,0.05)" }]}>
            <ActivityIndicator size="small" color={BRAND} />
            <Text style={{ flex: 1, fontSize: 12, color: c.onSurface, textAlign: "left" }}>
              مستنيين تأكيد الدفع من البوابة…
            </Text>
          </View>
        )}

        <Pressable
          onPress={pay}
          disabled={stage === "opening"}
          style={[styles.primary, { opacity: stage === "opening" ? 0.6 : 1 }]}
          accessibilityRole="button"
        >
          {stage === "opening" ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryText}>
              {stage === "waiting" || stage === "failed" ? "افتح صفحة الدفع تاني" : `ادفع الآن · ${formatEGP(amount)}`}
            </Text>
          )}
        </Pressable>

        {locked && (
          <Pressable onPress={() => check(true)} disabled={checking} style={[styles.outline, { borderColor: c.outlineVariant }]} accessibilityRole="button">
            {checking ? <ActivityIndicator size="small" color={BRAND} /> : <Text style={{ fontWeight: "700", color: c.onSurface }}>دفعت؟ تأكيد الدفع</Text>}
          </Pressable>
        )}

        <Pressable onPress={later} style={{ alignItems: "center", paddingVertical: 12 }} accessibilityRole="button">
          <Text style={{ color: c.onSurfaceVariant, fontSize: 13, fontWeight: "700" }}>ادفع لاحقًا وتابع الطلب</Text>
        </Pressable>
      </ScrollView>

      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={4000}>
        {toast ?? ""}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: BRAND, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  headerSub: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 8, textAlign: "left" },
  amount: { color: "#fff", fontSize: 30, fontWeight: "900", textAlign: "left" },
  option: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, padding: 12 },
  optionActive: { borderColor: BRAND, borderWidth: 2, backgroundColor: "rgba(29,78,216,0.05)" },
  note: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, borderWidth: 1, padding: 12 },
  primary: { height: 52, borderRadius: 14, backgroundColor: BRAND, alignItems: "center", justifyContent: "center", marginTop: 6 },
  primaryText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  outline: { height: 48, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});
