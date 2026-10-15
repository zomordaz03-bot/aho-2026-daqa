import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  Appbar,
  Button,
  Card,
  Divider,
  Snackbar,
  Surface,
  Text,
  useTheme,
} from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { orderTrackQuery } from "@/lib/queries";
import { ORDER_STATUS_AR, formatDate, formatEGP } from "@/lib/format";
import { ErrorState, LoadingState } from "@/components/States";
import { receiptHtml, shareReceiptPdf } from "@/lib/receipt";
import { ACCENT } from "@/lib/theme";

/** Printable invoice for a single order, with a PDF export. */
export default function Receipt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const query = useQuery({ ...orderTrackQuery(String(id)), refetchInterval: false });
  const order = query.data;

  if (query.isLoading) return <LoadingState label="بنجهّز الإيصال..." />;
  if (query.isError || !order)
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const storeName = typeof order.storeId === "object" ? order.storeId.name : "متجر AHO";
  const itemsTotal = order.items?.reduce((s, i) => s + i.price * i.quantity, 0) ?? order.subtotal;

  const download = async () => {
    setBusy(true);
    try {
      await shareReceiptPdf(receiptHtml(order, storeName));
    } catch (e) {
      setToast((e as Error)?.message || "تعذّر إنشاء ملف PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.Action icon="arrow-right" accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/orders"))}
        />
        <Appbar.Content title="إيصال الطلب" subtitle={`#${String(order._id ?? (order as { orderNumber?: string }).orderNumber ?? "").slice(-6)}`} />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.content}>
        <Card mode="outlined" style={styles.card}>
          <Card.Content style={{ gap: 2 }}>
            <Text variant="titleLarge" style={{ fontWeight: "900", color: theme.colors.primary }}>
              AHO
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              All Home Orders · كل مصر
            </Text>
            <Divider style={{ marginVertical: 8 }} />
            <Line label="المتجر" value={storeName} />
            <Line label="رقم الطلب" value={`#${String(order._id ?? (order as { orderNumber?: string }).orderNumber ?? "").slice(-6)}`} />
            <Line label="التاريخ" value={formatDate(order.createdAt)} />
            <Line label="الحالة" value={ORDER_STATUS_AR[order.status] ?? order.status} />
            {!!order.paymentMethod && (
              <Line
                label="طريقة الدفع"
                value={
                  order.paymentMethod === "cash"
                    ? "كاش عند الاستلام"
                    : order.paymentMethod === "wallet"
                      ? "AHO Pay"
                      : "بطاقة بنكية"
                }
              />
            )}
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <Card.Title title="المنتجات" />
          <Card.Content style={{ gap: 8 }}>
            {order.items?.map((item, i) => (
              <View key={`${item.name}-${i}`} style={{ gap: 2 }}>
                <View style={styles.row}>
                  <Text style={{ flex: 1, fontWeight: "700" }}>
                    {item.quantity}× {item.name}
                  </Text>
                  <Text style={{ fontWeight: "700" }}>{formatEGP((Number(item.price) || 0) * (Number(item.quantity) || 0))}</Text>
                </View>
                {!!item.selectedOptions?.length && (
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {item.selectedOptions.join("، ")}
                  </Text>
                )}
              </View>
            ))}
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <Card.Title title="الفاتورة" />
          <Card.Content style={{ gap: 6 }}>
            <Line label="إجمالي المنتجات" value={formatEGP(itemsTotal)} />
            <Line label="رسوم التوصيل" value={formatEGP(order.deliveryFee)} />
            {!!order.tip && <Line label="إكرامية الكابتن" value={formatEGP(order.tip)} />}
            {!!order.discount && <Line label="الخصم" value={`- ${formatEGP(order.discount)}`} />}
            <Divider style={{ marginVertical: 6 }} />
            <Line label="الإجمالي المدفوع" value={formatEGP(order.total)} bold />
          </Card.Content>
        </Card>

        {!!order.address && (
          <Card mode="outlined" style={styles.card}>
            <Card.Title title="عنوان التوصيل" />
            <Card.Content>
              <Text>{order.address.line1}</Text>
              {!!order.address.line2 && (
                <Text style={{ color: theme.colors.onSurfaceVariant }}>{order.address.line2}</Text>
              )}
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      <Surface elevation={3} style={[styles.bar, { backgroundColor: theme.colors.surface, bottom: 12 + insets.bottom }]}>
        <Button
          mode="contained"
          icon="file-pdf-box"
          buttonColor={ACCENT}
          textColor="#1F1300"
          loading={busy}
          disabled={busy}
          onPress={download}
          style={{ flex: 1 }}
        >
          تحميل الإيصال PDF
        </Button>
      </Surface>

      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={3500}>
        {toast ?? ""}
      </Snackbar>
    </SafeAreaView>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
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
  content: { padding: 16, paddingBottom: 120, gap: 12 },
  card: { borderRadius: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  bar: {
    position: "absolute",
    insetInline: 12,
    bottom: 18,
    borderRadius: 20,
    padding: 12,
    flexDirection: "row",
  },
});
