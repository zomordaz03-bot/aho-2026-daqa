import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  Appbar,
  Button,
  Card,
  Divider,
  HelperText,
  IconButton,
  Snackbar,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { AppImage } from "@/components/AppImage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { cart, cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { api } from "@/lib/api";
import { formatEGP } from "@/lib/format";
import { EmptyState } from "@/components/States";
import { usePrefs } from "@/lib/prefs";
import { ACCENT } from "@/lib/theme";

type CouponResult = { code: string; discount: number; message?: string };

export default function Cart() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = usePrefs();
  const state = useCart();

  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<CouponResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const subtotal = cartSubtotal(state);
  const delivery = state.lines.length ? state.deliveryFee : 0;
  const discount = coupon?.discount ?? 0;
  const total = Math.max(0, subtotal + delivery - discount);

  const applyCoupon = useMutation({
    mutationFn: (value: string) =>
      api<CouponResult>("/public/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: value, subtotal, storeId: state.storeId }),
      }),
    onSuccess: (data) => {
      setCoupon(data);
      setToast(data.message ?? t("تم تطبيق الكوبون 🎉", "Coupon applied 🎉"));
    },
    onError: (e: Error) => {
      setCoupon(null);
      setToast(e.message || t("الكوبون غير صالح", "Invalid coupon"));
    },
  });

  if (!state.lines.length) {
    return (
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <Appbar.Header mode="small" statusBarHeight={0}>
          <Appbar.BackAction
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
          />
          <Appbar.Content title={t("السلة", "Cart")} />
        </Appbar.Header>
        <EmptyState
          title={t("سلتك فاضية", "Your cart is empty")}
          body={t("اختار متجرك المفضل وابدأ الطلب.", "Pick a store and start ordering.")}
          actionLabel={t("تصفّح المتاجر", "Browse stores")}
          onAction={() => router.replace("/(tabs)/home")}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.BackAction
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
        />
        <Appbar.Content
          title={t("السلة", "Cart")}
          subtitle={`${state.storeName ?? ""} · ${cartCount(state)} ${t("صنف", "items")}`}
        />
        <Appbar.Action icon="account-group-outline" onPress={() => router.push("/group-order")} />
        <Appbar.Action
          icon="delete-outline"
          onPress={() => {
            cart.clear();
            setCoupon(null);
          }}
        />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.content}>
        {state.lines.map((line) => (
          <Card key={line.key} mode="outlined" style={styles.card}>
            <Card.Content style={styles.row}>
              <AppImage uri={line.image} style={styles.thumb} recyclingKey={line.key} decorative />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="titleSmall" style={{ fontWeight: "800" }} numberOfLines={2}>
                  {line.name}
                </Text>
                {!!line.options?.length && (
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                    numberOfLines={2}
                  >
                    {line.options.join(" · ")}
                  </Text>
                )}
                <Text style={{ color: theme.colors.primary, fontWeight: "800" }}>
                  {formatEGP(line.price * line.quantity)}
                </Text>
              </View>
              <View style={styles.stepper}>
                <IconButton
                  icon={line.quantity === 1 ? "trash-can-outline" : "minus"}
                  size={18}
                  mode="contained-tonal"
                  onPress={() => cart.setQuantity(line.key, line.quantity - 1)}
                />
                <Text style={{ fontWeight: "800", minWidth: 20, textAlign: "center" }}>
                  {line.quantity}
                </Text>
                <IconButton
                  icon="plus"
                  size={18}
                  mode="contained-tonal"
                  onPress={() => cart.setQuantity(line.key, line.quantity + 1)}
                />
              </View>
            </Card.Content>
          </Card>
        ))}

        <Card mode="outlined" style={styles.card}>
          <Card.Content style={{ gap: 8 }}>
            <Text variant="titleSmall" style={{ fontWeight: "800" }}>
              {t("كود الخصم", "Promo code")}
            </Text>
            <View style={styles.couponRow}>
              <TextInput
                mode="outlined"
                dense
                style={{ flex: 1 }}
                autoCapitalize="characters"
                placeholder={t("مثال: AHO20", "e.g. AHO20")}
                value={code}
                onChangeText={setCode}
              />
              <Button
                mode="contained-tonal"
                loading={applyCoupon.isPending}
                disabled={!code.trim() || applyCoupon.isPending}
                onPress={() => applyCoupon.mutate(code.trim().toUpperCase())}
              >
                {t("تطبيق", "Apply")}
              </Button>
            </View>
            {!!coupon && (
              <HelperText type="info" visible>
                {t("خصم", "Discount")} {formatEGP(coupon.discount)} · {coupon.code}
              </HelperText>
            )}
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <Card.Content style={{ gap: 6 }}>
            <SummaryRow label={t("الإجمالي الفرعي", "Subtotal")} value={formatEGP(subtotal)} />
            <SummaryRow label={t("رسوم التوصيل", "Delivery")} value={formatEGP(delivery)} />
            {discount > 0 && (
              <SummaryRow label={t("الخصم", "Discount")} value={`- ${formatEGP(discount)}`} />
            )}
            <Divider style={{ marginVertical: 6 }} />
            <SummaryRow label={t("الإجمالي", "Total")} value={formatEGP(total)} bold />
          </Card.Content>
        </Card>
      </ScrollView>

      <Surface elevation={3} style={[styles.bar, { backgroundColor: theme.colors.surface }]}>
        <View style={{ flex: 1 }}>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t("الإجمالي", "Total")}
          </Text>
          <Text variant="titleMedium" style={{ fontWeight: "900" }}>
            {formatEGP(total)}
          </Text>
        </View>
        <Button
          mode="contained"
          buttonColor={ACCENT}
          textColor="#1F1300"
          onPress={() =>
            router.push({
              pathname: "/checkout",
              params: coupon ? { code: coupon.code, discount: String(coupon.discount) } : {},
            })
          }
        >
          {t("إتمام الطلب", "Checkout")}
        </Button>
      </Surface>

      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={3000}>
        {toast ?? ""}
      </Snackbar>
    </SafeAreaView>
  );
}

function SummaryRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.summaryRow}>
      <Text
        style={{
          color: bold ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
          fontWeight: bold ? "900" : "500",
        }}
      >
        {label}
      </Text>
      <Text style={{ fontWeight: bold ? "900" : "700" }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 130, gap: 12 },
  card: { borderRadius: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  thumb: { width: 66, height: 66, borderRadius: 14, backgroundColor: "#E2E8F0" },
  stepper: { alignItems: "center", gap: 2 },
  couponRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bar: {
    position: "absolute",
    insetInline: 12,
    bottom: 18,
    borderRadius: 20,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
});
