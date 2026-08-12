import { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  Dialog,
  Divider,
  List,
  Portal,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { walletQuery, walletTxQuery } from "@/lib/queries";
import { api } from "@/lib/api";
import { formatDate, formatEGP } from "@/lib/format";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { usePrefs } from "@/lib/prefs";
import { ACCENT } from "@/lib/theme";
import type { WalletTransaction } from "@/lib/types";

const PRESETS = [5000, 10000, 20000, 50000];

const TX_ICON: Record<WalletTransaction["type"], string> = {
  topup: "arrow-down-circle-outline",
  payment: "arrow-up-circle-outline",
  refund: "cash-refund",
};

export default function Wallet() {
  const theme = useTheme();
  const qc = useQueryClient();
  const { t } = usePrefs();

  const wallet = useQuery(walletQuery());
  const txs = useQuery(walletTxQuery());

  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const topup = useMutation({
    mutationFn: (piasters: number) =>
      api<WalletTransaction>("/customer/wallet/topup", {
        method: "POST",
        body: JSON.stringify({ amount: piasters, provider: "paymob" }),
      }),
    onSuccess: async () => {
      setOpen(false);
      setAmount("");
      await qc.invalidateQueries({ queryKey: ["wallet"] });
      setToast(t("تم إرسال طلب الشحن ✅", "Top-up request sent ✅"));
    },
    onError: (e: Error) => setToast(e.message || t("تعذّر شحن الرصيد", "Top-up failed")),
  });

  const piasters = Math.round(Number(amount || 0) * 100);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <FlatList
        removeClippedSubviews
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={60}
        windowSize={7}
        data={txs.data ?? []}
        keyExtractor={(x) => x._id}
        contentContainerStyle={styles.content}
        refreshing={txs.isRefetching}
        onRefresh={() => {
          txs.refetch();
          wallet.refetch();
        }}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 10 }}>
            <Card
              mode="contained"
              style={{ backgroundColor: theme.colors.primary, borderRadius: 20 }}
            >
              <Card.Content style={{ gap: 6, paddingVertical: 18 }}>
                <Text style={{ color: ACCENT, fontWeight: "900" }}>AHO Pay</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onPrimary, opacity: 0.85 }}>
                  {t("رصيدك الحالي", "Current balance")}
                </Text>
                {wallet.isLoading ? (
                  <Skeleton height={32} width="45%" />
                ) : (
                  <Text
                    variant="headlineSmall"
                    style={{ color: theme.colors.onPrimary, fontWeight: "900" }}
                  >
                    {formatEGP(wallet.data?.balance ?? 0)}
                  </Text>
                )}
                <Button
                  mode="contained"
                  buttonColor={ACCENT}
                  textColor="#1F1300"
                  icon="plus"
                  style={{ marginTop: 10, alignSelf: "flex-start" }}
                  onPress={() => setOpen(true)}
                >
                  {t("شحن الرصيد", "Top up")}
                </Button>
              </Card.Content>
            </Card>

            <Text variant="titleSmall" style={{ fontWeight: "800" }}>
              {t("سجل المعاملات", "Transactions")}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Card mode="outlined" style={styles.card}>
            <List.Item
              title={
                item.type === "topup"
                  ? t("شحن رصيد", "Top-up")
                  : item.type === "refund"
                    ? t("استرداد", "Refund")
                    : t("دفع طلب", "Order payment")
              }
              description={`${formatDate(item.createdAt)}${item.reference ? ` · ${item.reference}` : ""}`}
              left={(p) => <List.Icon {...p} icon={TX_ICON[item.type] ?? "cash"} />}
              right={() => (
                <View style={{ alignItems: "flex-end", justifyContent: "center", gap: 4 }}>
                  <Text style={{ fontWeight: "900" }}>
                    {item.type === "payment" ? "- " : "+ "}
                    {formatEGP(item.amount)}
                  </Text>
                  <Chip compact textStyle={{ fontSize: 10 }}>
                    {item.status === "success"
                      ? t("ناجحة", "Success")
                      : item.status === "pending"
                        ? t("قيد التنفيذ", "Pending")
                        : t("فشلت", "Failed")}
                  </Chip>
                </View>
              )}
            />
          </Card>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        ListEmptyComponent={
          txs.isLoading ? (
            <View style={{ gap: 10 }}>
              <Skeleton height={70} radius={16} />
              <Skeleton height={70} radius={16} />
            </View>
          ) : txs.isError ? (
            <ErrorState error={txs.error} onRetry={() => txs.refetch()} />
          ) : (
            <EmptyState
              title={t("مفيش معاملات لحد دلوقتي", "No transactions yet")}
              body={t("اشحن رصيدك واستخدمه في أي طلب.", "Top up and pay for any order instantly.")}
            />
          )
        }
      />

      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>{t("شحن AHO Pay", "Top up AHO Pay")}</Dialog.Title>
          <Dialog.Content style={{ gap: 12 }}>
            <View style={styles.presets}>
              {PRESETS.map((p) => (
                <Chip key={p} selected={piasters === p} onPress={() => setAmount(String(p / 100))}>
                  {formatEGP(p)}
                </Chip>
              ))}
            </View>
            <TextInput
              mode="outlined"
              label={t("المبلغ بالجنيه", "Amount in EGP")}
              keyboardType="number-pad"
              value={amount}
              onChangeText={setAmount}
            />
            <Divider />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t("الدفع عبر بوابة مصرية آمنة.", "Paid through a secure Egyptian gateway.")}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>{t("إلغاء", "Cancel")}</Button>
            <Button
              mode="contained"
              loading={topup.isPending}
              disabled={piasters < 500 || topup.isPending}
              onPress={() => topup.mutate(piasters)}
            >
              {t("شحن", "Top up")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={3000}>
        {toast ?? ""}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  card: { borderRadius: 16 },
  presets: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
