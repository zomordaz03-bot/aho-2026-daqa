import { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Banner, Card, Divider, Text, useTheme } from "react-native-paper";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Animated, { FadeIn } from "react-native-reanimated";
import { orderTrackQuery } from "@/lib/queries";
import { ORDER_STATUS_AR, formatDate, formatEGP } from "@/lib/format";
import { ErrorState, LoadingState } from "@/components/States";
import type { OrderStatus } from "@/lib/types";
import { ACCENT } from "@/lib/theme";

/** Delivery pipeline shown as a vertical timeline. */
const STEPS: { status: OrderStatus; icon: string }[] = [
  { status: "pending", icon: "clock-outline" },
  { status: "accepted", icon: "check-circle-outline" },
  { status: "preparing", icon: "chef-hat" },
  { status: "ready", icon: "package-variant-closed" },
  { status: "picked_up", icon: "motorbike" },
  { status: "delivered", icon: "home-check-outline" },
];

export default function OrderDetails() {
  const { id, confirmed } = useLocalSearchParams<{ id: string; confirmed?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const qc = useQueryClient();

  const base = orderTrackQuery(String(id));
  const query = useQuery({
    ...base,
    // Live pipeline: poll fast while the order is active, stop when it ends.
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      return status === "delivered" || status === "cancelled" ? false : 8_000;
    },
    refetchIntervalInBackground: false,
  });

  const order = query.data;

  // Keep the orders list in sync whenever the tracked status advances.
  useEffect(() => {
    if (order?.status) qc.invalidateQueries({ queryKey: ["orders"] });
  }, [order?.status, qc]);

  if (query.isLoading) return <LoadingState label="بنتابع طلبك..." />;
  if (query.isError || !order)
    return <ErrorState message={(query.error as Error)?.message} onRetry={() => query.refetch()} />;

  const cancelled = order.status === "cancelled";
  const currentIndex = STEPS.findIndex((s) => s.status === order.status);
  const storeName = typeof order.storeId === "object" ? order.storeId.name : "متجر AHO";

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.BackAction onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/orders"))} />
        <Appbar.Content title={`طلب #${order._id.slice(-6)}`} subtitle={storeName} />
      </Appbar.Header>

      {confirmed === "1" && (
        <Banner visible icon="check-decagram" style={{ backgroundColor: theme.colors.primaryContainer }}>
          تم استلام طلبك بنجاح — هنبدأ التحضير حالاً.
        </Banner>
      )}

      <ScrollView contentContainerStyle={styles.content}>
        <Card mode="outlined" style={styles.card}>
          <Card.Content style={{ gap: 4 }}>
            <Text variant="titleMedium" style={{ fontWeight: "800" }}>
              {cancelled ? "الطلب ملغي" : ORDER_STATUS_AR[order.status] ?? order.status}
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {formatDate(order.createdAt)}
              {query.isFetching ? " · بنحدّث الحالة..." : ""}
            </Text>
          </Card.Content>
        </Card>

        {!cancelled && (
          <Card mode="outlined" style={styles.card}>
            <Card.Content>
              {STEPS.map((step, i) => {
                const done = i <= currentIndex;
                const active = i === currentIndex;
                return (
                  <Animated.View key={step.status} entering={FadeIn} style={styles.step}>
                    <View style={styles.stepIconCol}>
                      <View
                        style={[
                          styles.dot,
                          {
                            backgroundColor: done ? theme.colors.primary : theme.colors.surfaceVariant,
                            borderColor: active ? ACCENT : "transparent",
                          },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={step.icon as never}
                          size={16}
                          color={done ? "#fff" : theme.colors.onSurfaceVariant}
                        />
                      </View>
                      {i < STEPS.length - 1 && (
                        <View
                          style={[
                            styles.line,
                            { backgroundColor: i < currentIndex ? theme.colors.primary : theme.colors.surfaceVariant },
                          ]}
                        />
                      )}
                    </View>
                    <View style={{ flex: 1, paddingBottom: 18 }}>
                      <Text style={{ fontWeight: active ? "800" : "600" }}>
                        {ORDER_STATUS_AR[step.status] ?? step.status}
                      </Text>
                      {active && (
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          جاري التنفيذ الآن
                        </Text>
                      )}
                    </View>
                  </Animated.View>
                );
              })}
            </Card.Content>
          </Card>
        )}

        <OrderMap
          rider={order.rider}
          address={order.address}
          active={!cancelled && order.status !== "delivered"}
        />



        {!!order.rider?.name && (
          <Card mode="outlined" style={styles.card}>
            <Card.Content>
              <Text variant="titleSmall" style={{ fontWeight: "800" }}>
                الكابتن
              </Text>
              <Text>
                {order.rider.name}
                {order.rider.phone ? ` · ${order.rider.phone}` : ""}
              </Text>
            </Card.Content>
          </Card>
        )}

        <Card mode="outlined" style={styles.card}>
          <Card.Content style={{ gap: 8 }}>
            <Text variant="titleSmall" style={{ fontWeight: "800" }}>
              تفاصيل الطلب
            </Text>
            {order.items?.map((item, i) => (
              <View key={`${item.name}-${i}`} style={styles.row}>
                <Text style={{ flex: 1 }}>
                  {item.quantity}× {item.name}
                </Text>
                <Text>{formatEGP(item.price * item.quantity)}</Text>
              </View>
            ))}
            <Divider style={{ marginVertical: 4 }} />
            <View style={styles.row}>
              <Text style={{ flex: 1 }}>الإجمالي الفرعي</Text>
              <Text>{formatEGP(order.subtotal)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={{ flex: 1 }}>التوصيل</Text>
              <Text>{formatEGP(order.deliveryFee)}</Text>
            </View>
            {!!order.discount && (
              <View style={styles.row}>
                <Text style={{ flex: 1 }}>الخصم</Text>
                <Text style={{ color: theme.colors.primary }}>-{formatEGP(order.discount)}</Text>
              </View>
            )}
            <View style={styles.row}>
              <Text style={{ flex: 1, fontWeight: "800" }}>الإجمالي</Text>
              <Text style={{ fontWeight: "800" }}>{formatEGP(order.total)}</Text>
            </View>
          </Card.Content>
        </Card>

        {!!order.address && (
          <Card mode="outlined" style={styles.card}>
            <Card.Content>
              <Text variant="titleSmall" style={{ fontWeight: "800" }}>
                عنوان التوصيل
              </Text>
              <Text>{order.address.line1}</Text>
              {!!order.address.line2 && (
                <Text style={{ color: theme.colors.onSurfaceVariant }}>{order.address.line2}</Text>
              )}
            </Card.Content>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { borderRadius: 16 },
  step: { flexDirection: "row", gap: 12 },
  stepIconCol: { alignItems: "center", width: 32 },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  line: { width: 2, flex: 1, minHeight: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
