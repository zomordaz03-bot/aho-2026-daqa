import { useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Snackbar, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@/components/Icon";
import { addressesQuery, useSelectedAddress } from "@/lib/addresses";
import { walletQuery } from "@/lib/queries";
import { cart, cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { api } from "@/lib/api";
import { ordersRepo } from "@/lib/repository";
import { formatEGP } from "@/lib/format";
import { checkoutTotal, newPaymentRef } from "@/lib/checkout-total";
import { Skeleton } from "@/components/States";
import { ACCENT, BRAND, shadow } from "@/lib/theme";
import type { Order } from "@/lib/types";

// Same sections and order as the website checkout: brand header, address,
// items recap, payment method, notes, tip, summary and the confirm button.
type PaymentMethod = "cash" | "wallet" | "card";
const GREEN = "#059669";

export default function Checkout() {
  const c = useTheme().colors;
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ code?: string; discount?: string }>();

  const state = useCart();
  const addresses = useQuery(addressesQuery());
  const wallet = useQuery(walletQuery());
  const { address, select } = useSelectedAddress(addresses.data);

  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [notes, setNotes] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [gateway, setGateway] = useState(false);
  const [tipPreset, setTipPreset] = useState<number | "custom">(0);
  const [customTip, setCustomTip] = useState("");

  const subtotal = cartSubtotal(state);
  const delivery = state.lines.length ? state.deliveryFee : 0;
  const discount = Number(params.discount ?? 0) || 0;

  // Tip is entered in EGP but stored/sent in piasters like every other amount.
  const customTipValue = Number(customTip.replace(/[^\d.]/g, ""));
  const customTipValid = customTip.trim() !== "" && Number.isFinite(customTipValue) && customTipValue > 0 && customTipValue <= 500;
  const tipError = tipPreset === "custom" && customTip.trim() !== "" && !customTipValid ? "اكتب مبلغ صحيح بين ١ و ٥٠٠ جنيه" : null;
  const tip = tipPreset === "custom" ? (customTipValid ? Math.round(customTipValue * 100) : 0) : tipPreset;

  // Server-authoritative pricing; the local sum is only a fallback.
  const quote = useQuery({
    // Tip is deliberately left out of the quote and added once below.
    queryKey: ["order-quote", state.storeId, address?._id, params.code, method, subtotal],
    queryFn: () =>
      ordersRepo.quote({
        storeId: state.storeId!,
        addressId: address?._id,
        couponCode: params.code || undefined,
        paymentMethod: method,
        items: state.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, selectedOptions: l.options ?? [] })),
      }),
    enabled: Boolean(state.storeId && address?._id) && state.lines.length > 0,
    staleTime: 20_000,
    retry: 1,
  });

  const total = checkoutTotal({ quoteTotal: quote.data?.total, subtotal, delivery, discount, tip });
  const quoteSubtotal = quote.data?.subtotal ?? subtotal;
  const quoteDelivery = quote.data?.deliveryFee ?? delivery;
  const quoteDiscount = quote.data?.discount ?? discount;
  const quoteTax = quote.data?.tax ?? quote.data?.vat ?? 0;
  const balance = wallet.data?.balance ?? 0;
  const walletEnough = balance >= total;
  const unavailable = quote.data?.unavailableItems ?? [];

  const localEta = useMemo(() => (state.lines.length ? 25 + Math.min(20, state.lines.length * 3) : 0), [state.lines.length]);
  const eta = quote.data?.etaMinutes ?? localEta;

  const place = useMutation({
    mutationFn: (paymentRef?: string) =>
      api<Order>("/customer/orders", {
        method: "POST",
        body: JSON.stringify({
          storeId: state.storeId,
          items: state.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, selectedOptions: l.options ?? [] })),
          addressId: address?._id,
          paymentMethod: method,
          paymentRef,
          couponCode: params.code || undefined,
          tip: tip || undefined,
          notes: notes.trim() || undefined,
        }),
      }),
    onSuccess: async (order, paymentRef) => {
      cart.clear();
      await qc.invalidateQueries({ queryKey: ["orders"] });
      await qc.invalidateQueries({ queryKey: ["wallet"] });
      // Card / mobile wallet / Fawry: the order is created, now pay on the secure gateway.
      if (method === "card" && paymentRef) {
        router.replace({ pathname: "/payment", params: { orderId: order._id, amount: String(total), reference: paymentRef } });
        return;
      }
      router.replace({ pathname: "/order-success", params: { orderId: order._id, amount: String(total), method } });
    },
    onError: (e: Error) => setToast(e.message || "تعذّر تنفيذ الطلب"),
  });

  // A clear reason why the order can't be placed yet, shown above the button.
  const blockReason = !address
    ? "اختار عنوان التوصيل الأول"
    : tipError
      ? tipError
      : unavailable.length
        ? "شيل الأصناف غير المتاحة من السلة علشان تكمل"
        : method === "wallet" && !walletEnough
          ? "رصيد AHO Pay مش كفاية"
          : null;

  const submit = () => {
    if (blockReason) {
      setToast(blockReason);
      return;
    }
    if (method === "card") {
      setGateway(true);
      return;
    }
    place.mutate(undefined);
  };

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/cart"));

  if (!state.lines.length) {
    return (
      <SafeAreaView style={[styles.empty, { backgroundColor: c.background }]}>
        <Text style={{ fontSize: 18, fontWeight: "700", color: c.onSurface }}>لا يوجد ما يمكن إتمامه</Text>
        <Pressable onPress={() => router.replace("/(tabs)/home")} style={[styles.primaryBtn, { marginTop: 24, paddingHorizontal: 24 }]} accessibilityRole="button">
          <Text style={styles.primaryText}>تصفح المتاجر</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const list = addresses.data ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <SafeAreaView edges={["top"]} style={styles.header}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Pressable onPress={goBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="رجوع للسلة">
              <MaterialCommunityIcons name="arrow-right" size={22} color="#fff" />
            </Pressable>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>إتمام الطلب</Text>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 14, marginTop: 4, textAlign: "left" }}>
            من {state.storeName ?? "المتجر"} · {cartCount(state)} صنف
          </Text>
        </SafeAreaView>

        {/* Address */}
        <View style={styles.section}>
          <SectionTitle icon="map-marker" iconColor={ACCENT} title="عنوان التوصيل" action="إدارة" onAction={() => router.push("/addresses")} />
          {addresses.isLoading && !addresses.data ? (
            <Skeleton height={70} radius={14} />
          ) : list.length === 0 ? (
            <Pressable onPress={() => router.push("/addresses")} style={[styles.dashed, { borderColor: c.outlineVariant }]} accessibilityRole="button">
              <Text style={{ fontSize: 14, color: c.onSurfaceVariant, textAlign: "center" }}>أضف عنوان توصيل</Text>
            </Pressable>
          ) : (
            <View style={{ gap: 8 }}>
              {list.map((a) => {
                const active = a._id === address?._id;
                const zoneName = typeof a.zoneId === "object" ? a.zoneId.nameAr : "";
                return (
                  <Pressable
                    key={a._id}
                    onPress={() => select(a._id)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    style={[styles.option, active ? styles.optionActive : { borderColor: c.outlineVariant, backgroundColor: c.surface }]}
                  >
                    <View style={{ flex: 1, alignItems: "flex-start" }}>
                      <Text style={{ fontSize: 14, fontWeight: "700", color: c.onSurface }}>
                        {a.label || "عنوان"}
                        {!!zoneName && <Text style={{ fontWeight: "400", color: c.onSurfaceVariant }}> · {zoneName}</Text>}
                      </Text>
                      <Text style={{ fontSize: 12, color: c.onSurfaceVariant, marginTop: 2 }}>{a.line1}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* Items recap */}
        <View style={styles.section}>
          <SectionTitle title="أصناف الطلب" />
          <View style={[styles.box, { backgroundColor: c.surface, borderColor: c.outlineVariant }]}>
            {state.lines.map((l, i) => (
              <View key={l.key} style={[styles.recapRow, i > 0 && { borderTopWidth: 1, borderColor: c.outlineVariant }]}>
                <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, color: c.onSurface, textAlign: "left" }}>
                  <Text style={{ fontWeight: "700" }}>{l.quantity}×</Text> {l.name}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: "700", color: BRAND }}>{formatEGP(l.price * l.quantity)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Payment */}
        <View style={styles.section}>
          <SectionTitle title="طريقة الدفع" />
          <View style={{ gap: 8 }}>
            <PayOption icon="cash" title="الدفع عند الاستلام (كاش)" active={method === "cash"} onPress={() => setMethod("cash")} />
            <PayOption
              icon="wallet-outline"
              iconColor={ACCENT}
              title="AHO Pay"
              subtitle={`الرصيد المتاح ${wallet.isLoading ? "..." : formatEGP(balance)}${!walletEnough ? " · الرصيد غير كافٍ" : ""}`}
              active={method === "wallet"}
              onPress={() => setMethod("wallet")}
              action={!walletEnough ? { label: "اشحن", onPress: () => router.push("/(tabs)/wallet") } : undefined}
            />
            <PayOption icon="credit-card-outline" title="بطاقة / محفظة موبايل / فوري" subtitle="دفع آمن أونلاين قبل توصيل الطلب" active={method === "card"} onPress={() => setMethod("card")} />
          </View>
          {method === "wallet" && walletEnough && (
            <Text style={{ marginTop: 8, fontSize: 12, fontWeight: "700", color: GREEN, textAlign: "left" }}>
              هيتخصم {formatEGP(total)} من رصيد AHO Pay · المتبقي {formatEGP(Math.max(0, balance - total))}
            </Text>
          )}
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <SectionTitle title="ملاحظات (اختياري)" />
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="مثال: بدون بصل، دوّر على البواب..."
            placeholderTextColor={c.onSurfaceVariant}
            multiline
            style={[styles.textarea, { backgroundColor: c.surface, borderColor: c.outlineVariant, color: c.onSurface }]}
          />
        </View>

        {/* Tip */}
        <View style={styles.section}>
          <SectionTitle title="إكرامية الكابتن" />
          <Text style={{ fontSize: 11, color: c.onSurfaceVariant, marginTop: -4, marginBottom: 8, textAlign: "left" }}>اختياري — بتروح للكابتن بالكامل</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {[0, 500, 1000, 2000].map((v) => (
              <TipPill key={v} label={v === 0 ? "بدون" : formatEGP(v)} active={tipPreset === v} onPress={() => { setTipPreset(v); setCustomTip(""); }} />
            ))}
            <TipPill label="مبلغ آخر" active={tipPreset === "custom"} onPress={() => setTipPreset("custom")} />
          </View>
          {tipPreset === "custom" && (
            <TextInput
              value={customTip}
              onChangeText={setCustomTip}
              keyboardType="numeric"
              placeholder="المبلغ بالجنيه"
              placeholderTextColor={c.onSurfaceVariant}
              style={[styles.input, { marginTop: 8, backgroundColor: c.surface, borderColor: tipError ? c.error : c.outlineVariant, color: c.onSurface }]}
            />
          )}
          {!!tipError && <Text style={{ marginTop: 6, fontSize: 12, color: c.error, textAlign: "left" }}>{tipError}</Text>}
        </View>

        {/* Summary */}
        <View style={styles.section}>
          {unavailable.length > 0 && (
            <View style={[styles.alert, { borderColor: c.error }]}>
              <MaterialCommunityIcons name="alert-circle-outline" size={16} color={c.error} />
              <Text style={{ flex: 1, fontSize: 12, color: c.error, textAlign: "left" }}>
                أصناف مش متاحة دلوقتي: {unavailable.map((u) => u.name ?? u.productId).join("، ")} — شيلها من السلة علشان تكمل الطلب.
              </Text>
            </View>
          )}
          <View style={[styles.box, { backgroundColor: c.surface, borderColor: c.outlineVariant, padding: 16, gap: 8 }]}>
            <Row label="الإجمالي الفرعي" value={formatEGP(quoteSubtotal)} />
            {quoteDiscount > 0 && <Row label={params.code ? `خصم الأصناف (${params.code})` : "خصم العروض"} value={`- ${formatEGP(quoteDiscount)}`} color={GREEN} bold />}
            <Row label="رسوم التوصيل" value={formatEGP(quoteDelivery)} />
            {quoteTax > 0 && <Row label="ضريبة القيمة المضافة (14% على التوصيل)" value={formatEGP(quoteTax)} />}
            {tip > 0 && <Row label="إكرامية الكابتن" value={formatEGP(tip)} />}
            <Row label="وقت التوصيل المتوقع" value={`${eta} دقيقة`} icon="clock-outline" />
            <View style={{ height: 1, backgroundColor: c.outlineVariant, marginVertical: 4 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: c.onSurface }}>الإجمالي النهائي</Text>
              {quote.isFetching ? (
                <ActivityIndicator size="small" color={BRAND} />
              ) : (
                <Text style={{ fontSize: 16, fontWeight: "700", color: BRAND }}>{formatEGP(total)}</Text>
              )}
            </View>
            {quoteDiscount > 0 && <Text style={{ fontSize: 12, fontWeight: "700", color: GREEN, textAlign: "left" }}>وفّرت {formatEGP(quoteDiscount)} 🎉</Text>}
          </View>
        </View>

        {/* Confirm */}
        <View style={styles.section}>
          {!!blockReason && (
            <View style={[styles.rowGap, { justifyContent: "center", marginBottom: 8 }]}>
              <MaterialCommunityIcons name="information-outline" size={14} color={c.onSurfaceVariant} />
              <Text style={{ fontSize: 12, color: c.onSurfaceVariant }}>{blockReason}</Text>
            </View>
          )}
          <Pressable
            onPress={submit}
            disabled={place.isPending}
            style={[styles.primaryBtn, shadow.card, { opacity: place.isPending || blockReason ? 0.6 : 1 }]}
            accessibilityRole="button"
            accessibilityState={{ disabled: place.isPending || !!blockReason }}
          >
            {place.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryText}>تأكيد الطلب · {formatEGP(total)}</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>

      {/* Online payment confirm */}
      <Modal visible={gateway} transparent animationType="fade" onRequestClose={() => setGateway(false)}>
        <View style={styles.dialogBackdrop}>
          <View style={[styles.dialog, { backgroundColor: c.surface }]}>
            <Text style={{ fontSize: 18, fontWeight: "900", color: c.onSurface, textAlign: "left" }}>الدفع الإلكتروني</Text>
            <Text style={{ fontSize: 14, color: c.onSurfaceVariant, marginTop: 8, textAlign: "left" }}>
              هيتم تحويلك لبوابة الدفع لإتمام العملية بمبلغ <Text style={{ fontWeight: "900", color: c.onSurface }}>{formatEGP(total)}</Text>
            </Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 20 }}>
              <Pressable onPress={() => setGateway(false)} style={[styles.outlineBtn, { borderColor: c.outlineVariant }]} accessibilityRole="button">
                <Text style={{ fontWeight: "700", color: c.onSurface }}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setGateway(false);
                  place.mutate(newPaymentRef());
                }}
                style={[styles.primaryBtn, { flex: 1 }]}
                accessibilityRole="button"
              >
                <Text style={styles.primaryText}>ادفع الآن</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={3500}>
        {toast ?? ""}
      </Snackbar>
    </View>
  );
}

function SectionTitle({ title, icon, iconColor, action, onAction }: { title: string; icon?: string; iconColor?: string; action?: string; onAction?: () => void }) {
  const c = useTheme().colors;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
      <View style={styles.rowGap}>
        {icon && <MaterialCommunityIcons name={icon as never} size={16} color={iconColor ?? BRAND} />}
        <Text style={{ fontSize: 14, fontWeight: "700", color: c.onSurface }}>{title}</Text>
      </View>
      {action && (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={{ fontSize: 12, fontWeight: "700", color: BRAND }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

function PayOption({
  icon,
  iconColor = BRAND,
  title,
  subtitle,
  active,
  onPress,
  action,
}: {
  icon: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  active: boolean;
  onPress: () => void;
  action?: { label: string; onPress: () => void };
}) {
  const c = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      style={[styles.option, { borderRadius: 16 }, active ? styles.optionActive : { borderColor: c.outlineVariant, backgroundColor: c.surface }]}
    >
      <MaterialCommunityIcons name={icon as never} size={22} color={iconColor} />
      <View style={{ flex: 1, alignItems: "flex-start" }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: c.onSurface }}>{title}</Text>
        {!!subtitle && <Text style={{ fontSize: 12, color: c.onSurfaceVariant, marginTop: 2 }}>{subtitle}</Text>}
      </View>
      {action ? (
        <Pressable onPress={action.onPress} hitSlop={8}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: BRAND }}>{action.label}</Text>
        </Pressable>
      ) : (
        <MaterialCommunityIcons name={active ? "radiobox-marked" : "radiobox-blank"} size={20} color={active ? BRAND : c.onSurfaceVariant} />
      )}
    </Pressable>
  );
}

function TipPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const c = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.pill, active ? { backgroundColor: BRAND, borderColor: BRAND } : { backgroundColor: c.surface, borderColor: c.outlineVariant }]}
    >
      <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#fff" : c.onSurface }}>{label}</Text>
    </Pressable>
  );
}

function Row({ label, value, color, bold, icon }: { label: string; value: string; color?: string; bold?: boolean; icon?: string }) {
  const c = useTheme().colors;
  const col = color ?? c.onSurfaceVariant;
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
      <View style={[styles.rowGap, { flex: 1 }]}>
        {icon && <MaterialCommunityIcons name={icon as never} size={14} color={col} />}
        <Text style={{ fontSize: 14, color: col, fontWeight: bold ? "700" : "400", textAlign: "left", flexShrink: 1 }}>{label}</Text>
      </View>
      <Text style={{ fontSize: 14, color: col, fontWeight: bold ? "700" : "400" }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  header: { backgroundColor: BRAND, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  section: { paddingHorizontal: 20, marginTop: 20 },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 6 },
  dashed: { padding: 16, borderRadius: 16, borderWidth: 2, borderStyle: "dashed" },
  option: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 12, borderWidth: 1, padding: 12 },
  optionActive: { borderColor: BRAND, borderWidth: 2, backgroundColor: "rgba(29,78,216,0.05)" },
  box: { borderRadius: 16, borderWidth: 1 },
  recapRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 12 },
  textarea: { minHeight: 70, borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 14, textAlignVertical: "top", textAlign: "right" },
  input: { height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 14, textAlign: "right" },
  pill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  alert: { flexDirection: "row", alignItems: "flex-start", gap: 8, borderRadius: 16, borderWidth: 1, backgroundColor: "rgba(220,38,38,0.05)", padding: 12, marginBottom: 12 },
  primaryBtn: { height: 48, borderRadius: 12, backgroundColor: BRAND, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  outlineBtn: { height: 48, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  dialogBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
  dialog: { width: "100%", maxWidth: 400, borderRadius: 24, padding: 20 },
});
