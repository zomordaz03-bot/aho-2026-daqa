import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { Button, Card, Chip, SegmentedButtons, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ordersQuery } from "@/lib/queries";
import { ORDER_STATUS_AR, formatDate, formatEGP } from "@/lib/format";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { auth } from "@/lib/api";
import { usePrefs } from "@/lib/prefs";

const ORDER_STATUS_EN: Record<string, string> = {
  pending: "Pending",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready",
  assigned: "Rider assigned",
  picked_up: "Picked up",
  on_the_way: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const CLOSED = new Set(["delivered", "cancelled"]);

export default function Orders() {
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = usePrefs();
  const authed = auth.isAuthenticated;
  const [tab, setTab] = useState<"current" | "history">("current");

  const query = useQuery({
    ...ordersQuery(),
    enabled: authed,
    // Active orders change state fast — keep the tab fresh while it's open.
    refetchInterval: tab === "current" ? 20_000 : false,
  });

  const all = useMemo(() => query.data ?? [], [query.data]);
  const orders = useMemo(
    () => all.filter((o) => (tab === "current" ? !CLOSED.has(o.status) : CLOSED.has(o.status))),
    [all, tab],
  );

  if (!authed) {
    return (
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <EmptyState
          title={t("سجّل الدخول عشان تشوف طلباتك", "Sign in to see your orders")}
          body={t(
            "كل طلباتك السابقة والحالية هتكون هنا.",
            "All your current and past orders will live here.",
          )}
          actionLabel={t("تسجيل الدخول", "Sign in")}
          onAction={() => router.push("/(auth)/login")}
        />
      </SafeAreaView>
    );
  }

  const currentCount = all.filter((o) => !CLOSED.has(o.status)).length;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Text variant="titleLarge" style={styles.title}>
        {t("طلباتي", "My orders")}
      </Text>

      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <SegmentedButtons
          value={tab}
          onValueChange={(v) => setTab(v as typeof tab)}
          buttons={[
            {
              value: "current",
              label: `${t("الحالية", "Current")}${currentCount ? ` (${currentCount})` : ""}`,
              icon: "progress-clock",
            },
            { value: "history", label: t("السجل", "History"), icon: "history" },
          ]}
        />
      </View>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          removeClippedSubviews
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={60}
          windowSize={7}
          data={orders}
          keyExtractor={(o) => o._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} />
          }
          renderItem={({ item, index }) => {
            const storeName =
              typeof item.storeId === "object" ? item.storeId.name : t("متجر AHO", "AHO store");
            const done = CLOSED.has(item.status);
            const label =
              language === "ar"
                ? (ORDER_STATUS_AR[item.status] ?? item.status)
                : (ORDER_STATUS_EN[item.status] ?? item.status);
            return (
              <Animated.View entering={FadeInDown.delay(index * 40).duration(260)}>
                <Card style={styles.card} onPress={() => router.push(`/order/${item._id}`)}>
                  <Card.Content style={{ gap: 6 }}>
                    <View style={styles.row}>
                      <Text variant="titleMedium" numberOfLines={1} style={{ flex: 1 }}>
                        {storeName}
                      </Text>
                      <Chip
                        compact
                        style={{
                          backgroundColor: done
                            ? theme.colors.surfaceVariant
                            : theme.colors.primaryContainer,
                        }}
                      >
                        {label}
                      </Chip>
                    </View>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {formatDate(item.createdAt)} · {item.items?.length ?? 0} {t("صنف", "items")}
                    </Text>
                    <View style={styles.row}>
                      <Text variant="titleSmall" style={{ fontWeight: "800", flex: 1 }}>
                        {formatEGP(item.total)}
                      </Text>
                      <Button compact onPress={() => router.push(`/order/${item._id}`)}>
                        {done ? t("التفاصيل", "Details") : t("تتبّع", "Track")}
                      </Button>
                      {done && (
                        <Button compact onPress={() => router.push(`/receipt/${item._id}`)}>
                          {t("الفاتورة", "Receipt")}
                        </Button>
                      )}
                    </View>
                  </Card.Content>
                </Card>
              </Animated.View>
            );
          }}
          ListEmptyComponent={
            query.isLoading ? (
              <View style={{ gap: 12 }}>
                <Skeleton height={110} radius={16} />
                <Skeleton height={110} radius={16} />
              </View>
            ) : (
              <EmptyState
                title={
                  tab === "current"
                    ? t("مفيش طلبات جارية", "No active orders")
                    : t("لسه مفيش طلبات سابقة", "No past orders yet")
                }
                body={t(
                  "أول طلب ليك على AHO على بعد ضغطة.",
                  "Your first AHO order is one tap away.",
                )}
                actionLabel={t("تصفّح المتاجر", "Browse stores")}
                onAction={() => router.push("/(tabs)/home")}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontWeight: "900", paddingHorizontal: 16, paddingVertical: 8 },
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { borderRadius: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
