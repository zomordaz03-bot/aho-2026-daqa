import { useMemo } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { MaterialCommunityIcons } from "@/components/Icon";
import { ordersQuery } from "@/lib/queries";
import { ORDER_STATUS_AR, formatEGP } from "@/lib/format";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { useAuthed } from "@/lib/api";
import { orderPickupCode } from "@/lib/fulfillment";
import { BRAND } from "@/lib/theme";
import type { Order } from "@/lib/types";
import { BackButton } from "@/components/BackButton";

// Same status colours as the website "طلباتي" page.
const STATUS_COLOR: Record<string, [string, string]> = {
  pending: ["#FEF9C3", "#854D0E"],
  accepted: ["#DBEAFE", "#1E40AF"],
  preparing: ["#DBEAFE", "#1E40AF"],
  ready: ["#F3E8FF", "#6B21A8"],
  assigned: ["#E0E7FF", "#3730A3"],
  picked_up: ["#E0E7FF", "#3730A3"],
  on_the_way: ["#E0E7FF", "#3730A3"],
  arrived: ["#E0E7FF", "#3730A3"],
  delivered: ["#DCFCE7", "#166534"],
  cancelled: ["#FEE2E2", "#991B1B"],
};

const CLOSED = new Set(["delivered", "cancelled"]);

const timeAr = (d: Date) => d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });

/** Expected delivery: backend ETA if sent, otherwise ~40 min after the order. */
function expectedText(o: Order): string | null {
  if (o.status === "cancelled") return null;
  if (o.status === "delivered") return o.deliveredAt ? `اتسلم ${timeAr(new Date(o.deliveredAt))}` : "تم التسليم";
  const at = o.etaMinutes != null ? Date.now() + o.etaMinutes * 60_000 : new Date(o.createdAt).getTime() + 40 * 60_000;
  return o.fulfillment === "pickup" ? `جاهز للاستلام حوالي ${timeAr(new Date(at))}` : `التسليم المتوقع ${timeAr(new Date(at))}`;
}

export default function Orders() {
  const c = useTheme().colors;
  const router = useRouter();
  const authed = useAuthed();

  const query = useQuery({ ...ordersQuery(), enabled: authed, refetchInterval: 8000, staleTime: 0 });
  const orders = useMemo(() => query.data ?? [], [query.data]);

  const header = (
    <SafeAreaView edges={["top"]} style={styles.header}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
      <BackButton color={c.onPrimary} />
      <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={styles.h1}>طلباتي</Text>
      <Text style={styles.sub}>تتبع حالة طلباتك الحالية والسابقة</Text>
      </View>
      </View>
    </SafeAreaView>
  );

  if (!authed) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background }}>
        {header}
        <EmptyState
          title="سجّل الدخول عشان تشوف طلباتك"
          body="كل طلباتك السابقة والحالية هتكون هنا."
          actionLabel="تسجيل الدخول"
          onAction={() => router.push("/(auth)/login")}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {header}
      {query.isError && !orders.length ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o._id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} />}
          renderItem={({ item: o, index }) => {
            const store = typeof o.storeId === "object" ? o.storeId : null;
            const [bg, fg] = STATUS_COLOR[o.status] ?? ["#E5E7EB", "#374151"];
            const done = CLOSED.has(o.status);
            const expected = expectedText(o);
            return (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(260)}>
                <Pressable onPress={() => router.push(`/order/${o._id}`)} style={[styles.card, { backgroundColor: c.surface, borderColor: c.outlineVariant }]} accessibilityRole="button">
                  <View style={styles.rowTop}>
                    <View style={{ flex: 1, alignItems: "flex-start" }}>
                      <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: "700", color: c.onSurface }}>{store?.name || "متجر"}</Text>
                      <Text style={{ fontSize: 12, color: c.onSurfaceVariant, marginTop: 2 }}>
                        #{o._id.slice(-6).toUpperCase()} ·{" "}
                        {new Date(o.createdAt).toLocaleDateString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </Text>
                    </View>
                    <Text style={[styles.status, { backgroundColor: bg, color: fg }]}>{ORDER_STATUS_AR[o.status] ?? o.status}</Text>
                  </View>

                  <View style={{ marginTop: 10, alignItems: "flex-start" }}>
                    {(o.items ?? []).slice(0, 2).map((it, i) => (
                      <Text key={i} style={{ fontSize: 12, color: c.onSurfaceVariant }}>{it.quantity}× {it.name}</Text>
                    ))}
                    {(o.items?.length ?? 0) > 2 && <Text style={{ fontSize: 12, color: c.onSurfaceVariant }}>+ {o.items.length - 2} أصناف أخرى</Text>}
                  </View>

                  {o.fulfillment === "pickup" && !done && (
                    <View style={styles.pickupRow}>
                      <MaterialCommunityIcons name="storefront-outline" size={14} color={BRAND} />
                      <Text style={{ fontSize: 12, fontWeight: "700", color: BRAND }}>استلم بنفسك · كود الاستلام</Text>
                      <Text style={{ fontSize: 14, fontWeight: "900", letterSpacing: 3, color: BRAND }}>{orderPickupCode(o)}</Text>
                    </View>
                  )}

                  {!!expected && (
                    <View style={[styles.eta, { backgroundColor: done ? c.surfaceVariant : "rgba(29,78,216,0.08)" }]}>
                      <MaterialCommunityIcons name={done ? "check-circle-outline" : "clock-outline"} size={14} color={done ? c.onSurfaceVariant : BRAND} />
                      <Text style={{ fontSize: 12, fontWeight: "700", color: done ? c.onSurfaceVariant : BRAND }}>{expected}</Text>
                    </View>
                  )}

                  <View style={[styles.rowBottom, { borderColor: c.outlineVariant }]}>
                    <Text style={{ fontSize: 15, fontWeight: "800", color: BRAND, flex: 1, textAlign: "left" }}>{formatEGP(o.total)}</Text>
                    {o.status === "delivered" && (
                      <Pressable onPress={() => router.push(`/review/${o._id}`)} hitSlop={6} style={styles.rateBtn} accessibilityRole="button">
                        <MaterialCommunityIcons name="star-outline" size={14} color="#B45309" />
                        <Text style={{ fontSize: 12, fontWeight: "700", color: "#B45309" }}>قيّم الطلب</Text>
                      </Pressable>
                    )}
                    <Pressable onPress={() => router.push(done ? `/receipt/${o._id}` : `/order/${o._id}`)} hitSlop={6} style={styles.link} accessibilityRole="button">
                      <Text style={{ fontSize: 12, fontWeight: "700", color: BRAND }}>{done ? "الفاتورة" : "تتبع الطلب"}</Text>
                      <MaterialCommunityIcons name="chevron-left" size={14} color={BRAND} />
                    </Pressable>
                  </View>
                </Pressable>
              </Animated.View>
            );
          }}
          ListEmptyComponent={
            query.isLoading ? (
              <View style={{ gap: 12 }}>
                {[0, 1, 2].map((i) => <Skeleton key={i} height={96} radius={16} />)}
              </View>
            ) : (
              <View style={{ alignItems: "center", paddingVertical: 48 }}>
                <View style={styles.emptyIcon}>
                  <MaterialCommunityIcons name="package-variant" size={36} color={BRAND} />
                </View>
                <Text style={{ marginTop: 16, fontWeight: "700", color: c.onSurface }}>لا توجد طلبات بعد</Text>
                <Text style={{ marginTop: 4, fontSize: 13, color: c.onSurfaceVariant }}>ابدأ طلبك الأول الآن!</Text>
                <Pressable onPress={() => router.push("/(tabs)/home")} style={styles.primaryBtn} accessibilityRole="button">
                  <Text style={{ color: "#fff", fontWeight: "700" }}>تصفح المتاجر</Text>
                </Pressable>
              </View>
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pickupRow: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, marginTop: 10, backgroundColor: "rgba(29,78,216,0.08)", borderWidth: 1, borderColor: "rgba(29,78,216,0.25)" },
  header: { backgroundColor: BRAND, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  h1: { color: "#fff", fontSize: 18, fontWeight: "700", textAlign: "left" },
  sub: { color: "rgba(255,255,255,0.85)", fontSize: 14, marginTop: 4, textAlign: "left" },
  list: { padding: 20, paddingBottom: 120, gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  rowTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  status: { fontSize: 12, fontWeight: "700", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: "hidden" },
  eta: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, marginTop: 10 },
  rowBottom: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12, paddingTop: 12, borderTopWidth: 1 },
  rateBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FEF3C7", borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  link: { flexDirection: "row", alignItems: "center", gap: 2 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(29,78,216,0.1)", alignItems: "center", justifyContent: "center" },
  primaryBtn: { marginTop: 20, height: 44, paddingHorizontal: 24, borderRadius: 12, backgroundColor: BRAND, alignItems: "center", justifyContent: "center" },
});
