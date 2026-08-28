import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Appbar,
  Button,
  Card,
  Chip,
  Dialog,
  Divider,
  Portal,
  RadioButton,
  Snackbar,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addressesQuery, useSelectedAddress } from "@/lib/addresses";
import { walletQuery } from "@/lib/queries";
import { cart, cartSubtotal, useCart } from "@/lib/cart";
import { api } from "@/lib/api";
import { ordersRepo } from "@/lib/repository";

import { formatEGP } from "@/lib/format";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { usePrefs } from "@/lib/prefs";
import { ACCENT } from "@/lib/theme";
import type { Order } from "@/lib/types";

type PaymentMethod = "cash" | "wallet" | "card";

export default function Checkout() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { t } = usePrefs();
  const params = useLocalSearchParams<{ code?: string; discount?: string }>();

  const state = useCart();
  const addresses = useQuery(addressesQuery());
  const wallet = useQuery(walletQuery());
  const { address, selectedId, select } = useSelectedAddress(addresses.data);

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
  const customTipValid =
    customTip.trim() === ""
      ? false
      : Number.isFinite(customTipValue) && customTipValue > 0 && customTipValue <= 500;
  const tipError =
    tipPreset === "custom" && customTip.trim() !== "" && !customTipValid
      ? t("اكتب مبلغ صحيح بين ١ و ٥٠٠ جنيه", "Enter a valid amount between 1 and 500 EGP")
      : null;
  const tip =
    tipPreset === "custom" ? (customTipValid ? Math.round(customTipValue * 100) : 0) : tipPreset;

  // Server-authoritative pricing; the local sum is only a fallback.
  const quote = useQuery({
    queryKey: ["order-quote", state.storeId, address?._id, params.code, method, tip, subtotal],
    queryFn: () =>
      ordersRepo.quote({
        storeId: state.storeId!,
        addressId: address?._id,
        couponCode: params.code || undefined,
        paymentMethod: method,
        tip: tip || undefined,
        items: state.lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          selectedOptions: l.options ?? [],
        })),
      }),
    enabled: Boolean(state.storeId && address?._id) && state.lines.length > 0,
    staleTime: 20_000,
    retry: 1,
  });

  const total = quote.data?.total ?? Math.max(0, subtotal + delivery + tip - discount);
  // Every summary row mirrors the server quote so the rows always add up to `total`.
  const quoteSubtotal = quote.data?.subtotal ?? subtotal;
  const quoteDelivery = quote.data?.deliveryFee ?? delivery;
  const quoteDiscount = quote.data?.discount ?? discount;
  const quoteTax = quote.data?.tax ?? quote.data?.vat ?? 0;
  const balance = wallet.data?.balance ?? 0;
  const walletShort = method === "wallet" && balance < total;

  const localEta = useMemo(
    () => (state.lines.length ? 25 + Math.min(20, state.lines.length * 3) : 0),
    [state.lines.length],
  );
  const eta = quote.data?.etaMinutes ?? localEta;


  const place = useMutation({
    mutationFn: () =>
      api<Order>("/customer/orders", {
        method: "POST",
        body: JSON.stringify({
          storeId: state.storeId,
          items: state.lines.map((l) => ({
            productId: l.productId,
            quantity: l.quantity,
            selectedOptions: l.options ?? [],
          })),
          addressId: address?._id,
          paymentMethod: method,
          couponCode: params.code || undefined,
          tip: tip || undefined,
          notes: notes.trim() || undefined,
        }),
      }),
    onSuccess: async (order) => {
      cart.clear();
      await qc.invalidateQueries({ queryKey: ["orders"] });
      await qc.invalidateQueries({ queryKey: ["wallet"] });
      // Card orders finish on the payment screen; the rest go straight to success.
      if (method === "card") {
        router.replace({
          pathname: "/payment",
          params: { orderId: order._id, amount: String(total), method: "card" },
        });
        return;
      }
      router.replace({
        pathname: "/order-success",
        params: { orderId: order._id, amount: String(total), method },
      });
    },
    onError: (e: Error) =>
      setToast(e.message || t("تعذّر تنفيذ الطلب", "Couldn't place the order")),
  });

  const submit = () => {
    if (!address) {
      setToast(t("اختار عنوان التوصيل الأول", "Pick a delivery address first"));
      return;
    }
    if (tipError) {
      setToast(tipError);
      return;
    }
    const unavailable = quote.data?.unavailableItems ?? [];
    if (unavailable.length) {
      setToast(
        t(
          `أصناف مش متاحة: ${unavailable.map((u) => u.name ?? u.productId).join("، ")}`,
          `Unavailable items: ${unavailable.map((u) => u.name ?? u.productId).join(", ")}`,
        ),
      );
      return;
    }

    if (walletShort) {
      setToast(t("رصيد AHO Pay مش كفاية", "Not enough AHO Pay balance"));
      return;
    }
    if (method === "card") {
      setGateway(true);
      return;
    }
    place.mutate();
  };

  if (!state.lines.length) {
    return (
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <Appbar.Header mode="small" statusBarHeight={0}>
          <Appbar.BackAction onPress={() => router.replace("/(tabs)/home")} />
          <Appbar.Content title={t("إتمام الطلب", "Checkout")} />
        </Appbar.Header>
        <EmptyState
          title={t("مفيش حاجة في السلة", "Nothing to check out")}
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
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/cart"))}
        />
        <Appbar.Content
          title={t("إتمام الطلب", "Checkout")}
          subtitle={state.storeName ?? undefined}
        />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.content}>
        <Card mode="outlined" style={styles.card}>
          <Card.Title
            title={t("عنوان التوصيل", "Delivery address")}
            right={() => (
              <Button compact onPress={() => router.push("/addresses")}>
                {t("إدارة", "Manage")}
              </Button>
            )}
          />
          <Card.Content style={{ gap: 8 }}>
            {addresses.isLoading && !addresses.data ? (
              <Skeleton height={70} radius={14} />
            ) : addresses.isError && !addresses.data?.length ? (
              <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} />
            ) : !addresses.data?.length ? (
              <EmptyState
                title={t("مفيش عناوين", "No addresses yet")}
                actionLabel={t("إضافة عنوان", "Add address")}
                onAction={() => router.push("/addresses")}
              />
            ) : (
              <RadioButton.Group value={selectedId ?? address?._id ?? ""} onValueChange={select}>
                {addresses.data.map((a) => (
                  <RadioButton.Item
                    key={a._id}
                    value={a._id}
                    label={`${a.label ? `${a.label} — ` : ""}${a.line1}`}
                    labelVariant="bodyMedium"
                    style={{ paddingVertical: 0 }}
                  />
                ))}
              </RadioButton.Group>
            )}
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <Card.Title title={t("طريقة الدفع", "Payment method")} />
          <Card.Content>
            <RadioButton.Group value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
              <RadioButton.Item label={t("كاش عند الاستلام", "Cash on delivery")} value="cash" />
              <Divider />
              <RadioButton.Item
                label={`AHO Pay · ${wallet.isLoading ? "..." : formatEGP(balance)}`}
                value="wallet"
              />
              <Divider />
              <RadioButton.Item
                label={t("بطاقة بنكية (تجريبي)", "Bank card (demo)")}
                value="card"
              />
            </RadioButton.Group>
            {walletShort && (
              <Chip icon="alert" style={{ marginTop: 8 }}>
                {t("الرصيد أقل من إجمالي الطلب", "Balance is lower than the order total")}
              </Chip>
            )}
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <Card.Content>
            <TextInput
              mode="outlined"
              label={t("ملاحظات للكابتن (اختياري)", "Notes for the rider (optional)")}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
            />
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <Card.Title
            title={t("إكرامية الكابتن", "Rider tip")}
            subtitle={t("اختياري — بتروح للكابتن بالكامل", "Optional — goes fully to the rider")}
          />
          <Card.Content style={{ gap: 10 }}>
            <View style={styles.tipRow}>
              {[0, 500, 1000, 2000].map((v) => (
                <Chip
                  key={v}
                  selected={tipPreset === v}
                  showSelectedCheck={false}
                  onPress={() => {
                    setTipPreset(v);
                    setCustomTip("");
                  }}
                  style={
                    tipPreset === v ? { backgroundColor: theme.colors.primaryContainer } : undefined
                  }
                >
                  {v === 0 ? t("بدون", "None") : formatEGP(v)}
                </Chip>
              ))}
              <Chip
                selected={tipPreset === "custom"}
                showSelectedCheck={false}
                onPress={() => setTipPreset("custom")}
                style={
                  tipPreset === "custom"
                    ? { backgroundColor: theme.colors.primaryContainer }
                    : undefined
                }
              >
                {t("مبلغ آخر", "Custom")}
              </Chip>
            </View>
            {tipPreset === "custom" && (
              <TextInput
                mode="outlined"
                label={t("المبلغ بالجنيه", "Amount in EGP")}
                keyboardType="numeric"
                value={customTip}
                onChangeText={setCustomTip}
                error={!!tipError}
                right={<TextInput.Affix text={t("ج.م", "EGP")} />}
              />
            )}
            {!!tipError && (
              <Text variant="bodySmall" style={{ color: theme.colors.error }}>
                {tipError}
              </Text>
            )}
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <Card.Content style={{ gap: 6 }}>
            <Row label={t("الإجمالي الفرعي", "Subtotal")} value={formatEGP(quoteSubtotal)} />
            <Row label={t("رسوم التوصيل", "Delivery")} value={formatEGP(quoteDelivery)} />
            {quoteDiscount > 0 && (
              <Row
                label={`${t("خصم", "Discount")} ${params.code ?? ""}`}
                value={`- ${formatEGP(quoteDiscount)}`}
              />
            )}
            {quoteTax > 0 && (
              <Row label={t("ضريبة القيمة المضافة", "VAT")} value={formatEGP(quoteTax)} />
            )}
            {tip > 0 && <Row label={t("إكرامية الكابتن", "Rider tip")} value={formatEGP(tip)} />}
            <Row
              label={t("وقت التوصيل المتوقع", "Estimated time")}
              value={`${eta} ${t("دقيقة", "min")}`}
            />

            <Divider style={{ marginVertical: 6 }} />
            <Row label={t("الإجمالي", "Total")} value={formatEGP(total)} bold />
          </Card.Content>
        </Card>
      </ScrollView>

      <Surface elevation={3} style={[styles.bar, { backgroundColor: theme.colors.surface }]}>
        <View style={{ flex: 1 }}>
          <Text
            variant="bodySmall"
            style={{ color: theme.colors.onSurfaceVariant }}
            numberOfLines={1}
          >
            {address ? address.line1 : t("اختار عنوان", "Choose an address")}
          </Text>
          <Text variant="titleMedium" style={{ fontWeight: "900" }}>
            {formatEGP(total)}
          </Text>
        </View>
        <Button
          mode="contained"
          buttonColor={ACCENT}
          textColor="#1F1300"
          loading={place.isPending}
          disabled={place.isPending || !address || !!tipError}
          onPress={submit}
        >
          {t("تأكيد الطلب", "Place order")}
        </Button>
      </Surface>

      <Portal>
        <Dialog visible={gateway} onDismiss={() => setGateway(false)}>
          <Dialog.Title>{t("الدفع الإلكتروني", "Online payment")}</Dialog.Title>
          <Dialog.Content style={{ gap: 10 }}>
            <Text>
              {t(
                "هيتم تحويلك لبوابة الدفع لإتمام العملية بمبلغ",
                "You'll be redirected to the payment gateway for",
              )}{" "}
              <Text style={{ fontWeight: "900" }}>{formatEGP(total)}</Text>
            </Text>
            {place.isPending && <ActivityIndicator animating />}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setGateway(false)}>{t("إلغاء", "Cancel")}</Button>
            <Button
              mode="contained"
              disabled={place.isPending}
              onPress={() => {
                setGateway(false);
                place.mutate();
              }}
            >
              {t("ادفع الآن", "Pay now")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={3500}>
        {toast ?? ""}
      </Snackbar>
    </SafeAreaView>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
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
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  tipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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
