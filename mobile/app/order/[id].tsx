import { orderPickupCode } from "@/lib/fulfillment";
import { useEffect, useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text as RNText, View } from "react-native";
import {
  Banner,
  Button,
  Card,
  Chip,
  Dialog,
  Divider,
  Portal,
  Snackbar,
  Text,
  useTheme,
} from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Animated, { FadeIn } from "react-native-reanimated";
import { orderTrackQuery } from "@/lib/queries";
import { ordersRepo } from "@/lib/repository";
import { cacheOrder, getCachedOrder, savedAgo, useNetwork } from "@/lib/offline";
import { enqueueAction, removeAction, retryAction, useQueuedActions } from "@/lib/action-queue";
import { useOrderRealtime } from "@/lib/realtime";
import { estimateEta, useOrderStageAlerts } from "@/lib/live-order";
import { ORDER_STATUS_AR, formatDate, formatEGP } from "@/lib/format";
import { ErrorState, LoadingState } from "@/components/States";
import type { Address, OrderStatus } from "@/lib/types";
import { ACCENT, BRAND, shadow } from "@/lib/theme";
import { fetchDirections } from "@/lib/maps";
import { distanceKm, type LatLng } from "@/lib/tile-math";
import { TileMap, type MapMarker } from "@/components/TileMap";

/** Delivery pipeline shown as a vertical timeline. */
const CANCEL_REASONS = ["غيّرت رأيي", "الطلب اتأخر", "طلبت بالغلط", "عايز أعدّل الطلب"];

const STEPS: { status: OrderStatus; icon: string }[] = [
  { status: "pending", icon: "clock-outline" },
  { status: "accepted", icon: "check-circle-outline" },
  { status: "preparing", icon: "chef-hat" },
  { status: "ready", icon: "package-variant-closed" },
  { status: "assigned", icon: "account-check-outline" },
  { status: "picked_up", icon: "bag-checked" },
  { status: "on_the_way", icon: "motorbike" },
  { status: "arrived", icon: "map-marker-check-outline" },
  { status: "delivered", icon: "home-check-outline" },
];

export default function OrderDetails() {
  const { id, confirmed } = useLocalSearchParams<{ id: string; confirmed?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const qc = useQueryClient();

  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const { online, wasOffline } = useNetwork();
  const cached = useMemo(() => getCachedOrder(String(id)), [id]);

  const base = orderTrackQuery(String(id));

  // Real-time first: WebSocket, then SSE. Polling only runs while no stream is
  // connected (backend without a stream endpoint, or a flaky network).
  const realtime = useOrderRealtime(String(id), (update) => {
    qc.setQueryData(base.queryKey, (prev) => (prev ? { ...prev, ...update } : (update as never)));
  });

  const query = useQuery({
    ...base,
    // Last known state renders instantly (and keeps rendering while offline).
    placeholderData: cached?.order,
    networkMode: "offlineFirst",
    // Live pipeline: poll fast while the order is active, stop when it ends.
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      if (status === "delivered" || status === "cancelled") return false;
      return realtime.state === "live" ? false : 8_000;
    },
    refetchIntervalInBackground: false,
  });

  const order = query.data ?? cached?.order;
  const etaMinutes = estimateEta(order);

  // Native notification on every status change, even outside the app.
  useOrderStageAlerts(String(id), order?.status, etaMinutes);

  // Mirror every fresh payload to disk for the next offline session.
  useEffect(() => {
    if (query.data) cacheOrder(query.data);
  }, [query.data]);

  // Pending offline actions for this order (cancel / payment update).
  const queued = useQueuedActions(String(id));
  const pendingCancel = queued.find((a) => a.kind === "cancel-order") ?? null;
  const pendingPayment = queued.find((a) => a.kind === "payment-update") ?? null;

  const cancel = useMutation({
    mutationFn: async () => {
      const body = { reason: reason ?? undefined };
      // Offline: park the cancellation and let the queue send it on reconnect.
      if (!online) {
        enqueueAction({
          kind: "cancel-order",
          orderId: String(id),
          path: `/customer/orders/${id}/cancel`,
          method: "POST",
          body,
        });
        return { queued: true } as const;
      }
      await ordersRepo.cancel(String(id), reason ?? undefined);
      return { queued: false } as const;

    },
    onSuccess: async (res) => {
      setCancelOpen(false);
      if (res.queued) {
        setToast("مفيش نت — طلب الإلغاء اتسجل وهيتبعت أول ما النت يرجع.");
        return;
      }
      setToast("تم إلغاء الطلب.");
      await qc.invalidateQueries({ queryKey: ["orders"] });
      await query.refetch();
    },
    onError: (e: Error) => setToast(e.message || "تعذّر إلغاء الطلب، حاول تاني."),
  });

  const confirmPayment = useMutation({
    mutationFn: async () => {
      const body = { status: "paid", method: order?.paymentMethod ?? "cash" };
      if (!online) {
        enqueueAction({
          kind: "payment-update",
          orderId: String(id),
          path: `/customer/orders/${id}/payment`,
          method: "POST",
          body,
        });
        return { queued: true } as const;
      }
      await ordersRepo.pay(String(id), body);
      return { queued: false } as const;
    },
    onSuccess: async (res) => {
      if (res.queued) {
        setToast("مفيش نت — تأكيد الدفع اتسجل وهيتبعت أول ما النت يرجع.");
        return;
      }
      setToast("تم تحديث حالة الدفع.");
      await qc.invalidateQueries({ queryKey: ["wallet"] });
      await query.refetch();
    },
    onError: (e: Error) => setToast(e.message || "تعذّر تحديث الدفع، حاول تاني."),
  });

  // Keep the orders list in sync whenever the tracked status advances.
  useEffect(() => {
    if (order?.status) qc.invalidateQueries({ queryKey: ["orders"] });
  }, [order?.status, qc]);

  if (query.isLoading && !order) return <LoadingState label="بنتابع طلبك..." />;
  if (!order) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const cancelled = order.status === "cancelled";
  const canCancel = ["pending", "accepted", "preparing"].includes(order.status);
  const currentIndex = STEPS.findIndex((s) => s.status === order.status);
  const storeName = typeof order.storeId === "object" ? order.storeId.name : "متجر AHO";

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <View style={styles.brandHeader}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/orders"))}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="رجوع"
          >
            <MaterialCommunityIcons name="arrow-right" size={22} color="#fff" />
          </Pressable>
          <RNText style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>طلب #{String(order._id ?? (order as { orderNumber?: string }).orderNumber ?? "").slice(-6)}</RNText>
        </View>
        <RNText style={{ color: "rgba(255,255,255,0.85)", fontSize: 14, marginTop: 4, textAlign: "left" }}>{storeName}</RNText>
      </View>

      {confirmed === "1" && (
        <Banner
          visible
          icon="check-decagram"
          style={{ backgroundColor: theme.colors.primaryContainer }}
        >
          تم استلام طلبك بنجاح — هنبدأ التحضير حالاً.
        </Banner>
      )}

      {!online && (
        <Banner visible icon="wifi-off" style={{ backgroundColor: theme.colors.errorContainer }}>
          {`مفيش نت دلوقتي — بنعرضلك آخر حالة محفوظة${
            cached ? ` (${savedAgo(cached.savedAt)})` : ""
          }. هنزامن تلقائي أول ما النت يرجع.`}
        </Banner>
      )}
      {online && wasOffline && (
        <Banner
          visible
          icon="cloud-sync-outline"
          style={{ backgroundColor: theme.colors.primaryContainer }}
        >
          رجع الاتصال — بنزامن حالة الطلب دلوقتي...
        </Banner>
      )}

      {queued.length > 0 && (
        <Banner
          visible
          icon={
            queued.some((a) => a.status === "failed") ? "alert-circle-outline" : "progress-clock"
          }
          style={{
            backgroundColor: queued.some((a) => a.status === "failed")
              ? theme.colors.errorContainer
              : theme.colors.secondaryContainer,
          }}
          actions={queued
            .filter((a) => a.status === "failed")
            .map((a) => ({ label: "إعادة المحاولة", onPress: () => retryAction(a.id, qc) }))}
        >
          {queued
            .map((a) => {
              const name = a.kind === "cancel-order" ? "إلغاء الطلب" : "تأكيد الدفع";
              return a.status === "failed"
                ? `${name}: فشل الإرسال — ${a.lastError ?? "حاول تاني"}`
                : `${name}: معلّقة — هتتبعت أول ما النت يرجع.`;
            })
            .join("\n")}
        </Banner>
      )}

      <ScrollView contentContainerStyle={styles.content}>
        <LiveHero
          status={order.status}
          cancelled={cancelled}
          etaMinutes={etaMinutes}
          updatedAt={query.dataUpdatedAt || Date.now()}
          subtitle={`${formatDate(order.createdAt)}${
            !online
              ? " · بيانات محفوظة (أوفلاين)"
              : realtime.state === "live"
                ? " · متابعة لحظية 🟢"
                : query.isFetching
                  ? " · بنحدّث الحالة..."
                  : " · تحديث كل ٨ ثواني"
          }`}
        />

        {order.fulfillment === "pickup" && !cancelled && order.status !== "delivered" && (
          <Card mode="outlined" style={[styles.card, { borderColor: "rgba(29,78,216,0.35)" }]}>
            <Card.Content style={{ alignItems: "center", gap: 4 }}>
              <Text style={{ fontWeight: "700" }}>استلم بنفسك من الفرع</Text>
              <Text style={{ fontSize: 12, opacity: 0.7 }}>قول الكود ده للكاشير علشان تاخد طلبك</Text>
              <Text style={{ fontSize: 34, fontWeight: "900", letterSpacing: 8 }}>{orderPickupCode(order)}</Text>
            </Card.Content>
          </Card>
        )}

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
                            backgroundColor: done
                              ? theme.colors.primary
                              : theme.colors.surfaceVariant,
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
                            {
                              backgroundColor:
                                i < currentIndex
                                  ? theme.colors.primary
                                  : theme.colors.surfaceVariant,
                            },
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
          store={storeLatLng(order.storeId)}
          route={order.route}
          etaMinutes={etaMinutes}
          live={realtime.state === "live"}
          status={order.status}
          active={!cancelled && order.status !== "delivered"}
        />

        {!!order.rider?.name && (
          <View style={[styles.riderCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant }]}>
            <View style={styles.riderIcon}>
              <MaterialCommunityIcons name="motorbike" size={18} color={BRAND} />
            </View>
            <View style={{ flex: 1, alignItems: "flex-start" }}>
              <RNText numberOfLines={1} style={{ fontSize: 13, fontWeight: "700", color: theme.colors.onSurface }}>{order.rider.name}</RNText>
              <RNText style={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}>الكابتن بتاعك</RNText>
            </View>
            {!!order.rider.phone && (
              <Pressable
                onPress={() => Linking.openURL(`tel:${order.rider!.phone}`)}
                style={styles.callBtn}
                accessibilityRole="button"
                accessibilityLabel="اتصل بالكابتن"
              >
                <MaterialCommunityIcons name="phone" size={16} color="#fff" />
              </Pressable>
            )}
          </View>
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
                <Text>{formatEGP((Number(item.price) || 0) * (Number(item.quantity) || 0))}</Text>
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
        <Button
          mode="outlined"
          icon="receipt"
          onPress={() => router.push(`/receipt/${order._id}`)}
          style={{ borderRadius: 14 }}
        >
          عرض إيصال الطلب
        </Button>

        {(order.paymentMethod === "card" || order.paymentMethod === "wallet") && !cancelled && (
          <Button
            mode="outlined"
            icon={pendingPayment ? "progress-clock" : "credit-card-check-outline"}
            loading={confirmPayment.isPending}
            disabled={confirmPayment.isPending || !!pendingPayment}
            onPress={() => confirmPayment.mutate()}
            style={{ borderRadius: 14 }}
          >
            {pendingPayment ? "تأكيد الدفع معلّق..." : "تأكيد / تحديث الدفع"}
          </Button>
        )}

        {canCancel && (
          <Button
            mode="text"
            icon={pendingCancel ? "progress-clock" : "close-circle-outline"}
            textColor={theme.colors.error}
            disabled={!!pendingCancel && pendingCancel.status === "pending"}
            onPress={() => (pendingCancel?.status === "pending" ? undefined : setCancelOpen(true))}
          >
            {pendingCancel?.status === "pending"
              ? "طلب الإلغاء معلّق — هيتبعت أول ما النت يرجع"
              : online
                ? "إلغاء الطلب"
                : "إلغاء الطلب (هيتبعت لما النت يرجع)"}
          </Button>
        )}
        {!!pendingCancel && pendingCancel.status === "pending" && (
          <Button mode="text" onPress={() => removeAction(pendingCancel.id)}>
            تراجع عن طلب الإلغاء المعلّق
          </Button>
        )}
        {order.status === "delivered" && (
          <Button
            mode="contained"
            icon="star-outline"
            onPress={() => router.push(`/review/${order._id}`)}
          >
            قيّم الطلب والكابتن
          </Button>
        )}
        {!canCancel && !cancelled && order.status !== "delivered" && (
          <Text
            variant="bodySmall"
            style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}
          >
            مش هينفع تلغي الطلب بعد ما الكابتن استلمه — كلّم الدعم لو محتاج مساعدة.
          </Text>
        )}
      </ScrollView>

      <Portal>
        <Dialog visible={cancelOpen} onDismiss={() => !cancel.isPending && setCancelOpen(false)}>
          <Dialog.Title>تأكيد إلغاء الطلب</Dialog.Title>
          <Dialog.Content style={{ gap: 12 }}>
            <Text>
              {online
                ? "متأكد إنك عايز تلغي الطلب؟ الخطوة دي مش هينفع تتراجع فيها."
                : "مفيش نت دلوقتي — هنسجّل طلب الإلغاء ونبعته تلقائي أول ما الاتصال يرجع."}
            </Text>
            <View style={styles.reasons}>
              {CANCEL_REASONS.map((r) => (
                <Chip
                  key={r}
                  selected={reason === r}
                  showSelectedCheck={false}
                  onPress={() => setReason(reason === r ? null : r)}
                  style={
                    reason === r ? { backgroundColor: theme.colors.errorContainer } : undefined
                  }
                >
                  {r}
                </Chip>
              ))}
            </View>
            {cancel.isError && (
              <Text variant="bodySmall" style={{ color: theme.colors.error }}>
                {(cancel.error as Error)?.message || "تعذّر إلغاء الطلب."}
              </Text>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={cancel.isPending} onPress={() => setCancelOpen(false)}>
              رجوع
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor="#fff"
              loading={cancel.isPending}
              disabled={cancel.isPending}
              onPress={() => cancel.mutate()}
            >
              تأكيد الإلغاء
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

const STAGE_TEXT: Partial<Record<OrderStatus, string>> = {
  pending: "بانتظار تأكيد المتجر",
  accepted: "المتجر قبل طلبك",
  preparing: "المتجر بيجهز طلبك",
  ready: "طلبك جاهز وبانتظار الكابتن",
  assigned: "الكابتن رايح للمتجر",
  picked_up: "الكابتن استلم طلبك",
  on_the_way: "الكابتن في الطريق إليك",
  arrived: "الكابتن وصل! استعد للاستلام",
};

/** Blue countdown card like the website tracker: stage text, mm:ss and arrival time. */
function LiveHero({
  status,
  cancelled,
  etaMinutes,
  updatedAt,
  subtitle,
}: {
  status: OrderStatus;
  cancelled: boolean;
  etaMinutes: number | null | undefined;
  updatedAt: number;
  subtitle: string;
}) {
  const done = cancelled || status === "delivered";
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [done]);
  const target = etaMinutes != null && !done ? updatedAt + etaMinutes * 60_000 : null;
  const remaining = target != null ? Math.max(0, Math.round((target - now) / 1000)) : null;
  const mm = remaining != null ? Math.floor(remaining / 60) : 0;
  const ss = remaining != null ? remaining % 60 : 0;
  const clock =
    target != null ? new Date(target).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) : null;

  return (
    <View style={[styles.hero, cancelled && { backgroundColor: "#B91C1C" }, status === "delivered" && { backgroundColor: "#047857" }, shadow.card]}>
      <RNText style={styles.heroStage}>
        {cancelled ? "الطلب ملغي" : status === "delivered" ? "تم توصيل طلبك 🎉" : (STAGE_TEXT[status] ?? ORDER_STATUS_AR[status] ?? "جاري متابعة طلبك")}
      </RNText>
      {!done && (
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 6 }}>
          {remaining != null && remaining > 0 ? (
            <RNText style={styles.heroTime} accessibilityLiveRegion="polite">
              {String(mm).padStart(2, "0")}
              <RNText style={{ fontSize: 24, opacity: 0.8 }}>:{String(ss).padStart(2, "0")}</RNText>
            </RNText>
          ) : (
            <RNText style={[styles.heroTime, { fontSize: 24 }]}>على وصول</RNText>
          )}
          {!!clock && <RNText style={styles.heroSmall}>الوصول حوالي {clock}</RNText>}
        </View>
      )}
      <RNText style={[styles.heroSmall, { marginTop: 8 }]}>{subtitle}</RNText>
    </View>
  );
}

/** Egypt (Mansoura) fallback centre when the backend has no coordinates yet. */
const FALLBACK = { lat: 31.0409, lng: 31.3785 };

function OrderMap({
  rider,
  address,
  store,
  route,
  etaMinutes,
  live,
  status,
  active,
}: {
  rider?: { name?: string; phone?: string; lat?: number; lng?: number };
  address?: Address;
  store?: { lat?: number; lng?: number } | null;
  route?: { lat: number; lng: number }[];
  etaMinutes?: number | null;
  live: boolean;
  status: OrderStatus;
  active: boolean;
}) {
  const theme = useTheme();

  const destination = useMemo<LatLng>(
    () => (okPoint(address) ? { lat: Number(address!.lat), lng: Number(address!.lng) } : FALLBACK),
    [address?.lat, address?.lng],
  );
  const riderPoint = useMemo<LatLng | null>(
    () => (okPoint(rider) ? { lat: Number(rider!.lat), lng: Number(rider!.lng) } : null),
    [rider?.lat, rider?.lng],
  );
  const storePoint = useMemo<LatLng | null>(
    () => (okPoint(store) ? { lat: Number(store!.lat), lng: Number(store!.lng) } : null),
    [store?.lat, store?.lng],
  );
  const hasServerRoute = Boolean(route && route.length > 1);
  const [mapboxRoute, setMapboxRoute] = useState<LatLng[] | null>(null);
  const [mapboxEta, setMapboxEta] = useState<number | null>(null);

  // Courier → home if moving, otherwise store → home, via the AHO maps proxy.
  const from = riderPoint ?? storePoint;
  useEffect(() => {
    if (hasServerRoute || !from) {
      setMapboxRoute(null);
      setMapboxEta(null);
      return;
    }
    const controller = new AbortController();
    fetchDirections(from, destination, controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      setMapboxRoute(res?.route ?? null);
      setMapboxEta(res?.etaMinutes ?? null);
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasServerRoute, from?.lat, from?.lng, destination.lat, destination.lng]);

  const path = useMemo<LatLng[] | null>(() => {
    if (route && route.length > 1) return route;
    if (mapboxRoute && mapboxRoute.length > 1) return mapboxRoute;
    return from ? [from, destination] : null;
  }, [route, mapboxRoute, from, destination]);

  const straightLine = !hasServerRoute && !(mapboxRoute && mapboxRoute.length > 1);
  const shownEta = etaMinutes ?? mapboxEta;
  const km = from ? distanceKm(from, destination) : null;

  const markers: MapMarker[] = [{ id: "home", coord: destination, color: BRAND, icon: "home" }];
  if (storePoint) markers.push({ id: "store", coord: storePoint, color: "#059669", icon: "storefront" });
  if (riderPoint) markers.push({ id: "rider", coord: riderPoint, color: ACCENT, icon: "motorbike" });

  const hint = riderPoint
    ? live
      ? "الكابتن في الطريق ليك — الموقع بيتحدث لحظياً."
      : "الكابتن في الطريق ليك — بنحدّث الموقع كل ٨ ثواني."
    : status === "ready"
      ? "الطلب جاهز ومستني الكابتن يستلمه."
      : "هنعرض مكان الكابتن على الخريطة أول ما يستلم الطلب.";

  return (
    <Card mode="outlined" style={[styles.card, { overflow: "hidden" }]}>
      <TileMap
        height={210}
        markers={markers}
        path={path}
        dashed={straightLine}
        fit={markers.map((m) => m.coord)}
        center={destination}
        dark={theme.dark}
      />

      {active && (shownEta != null || riderPoint) && (
        <View style={[styles.etaBar, { backgroundColor: theme.colors.primaryContainer }]}>
          <MaterialCommunityIcons
            name={live ? "access-point" : "clock-outline"}
            size={16}
            color={theme.colors.onPrimaryContainer}
          />
          <Text style={{ fontWeight: "800", color: theme.colors.onPrimaryContainer }}>
            {shownEta != null ? `الوصول خلال ~${shownEta} دقيقة` : "الكابتن في الطريق"}
            {km != null ? ` · ${km.toFixed(1)} كم` : ""}
          </Text>
          {live && (
            <Text
              variant="bodySmall"
              style={{ marginStart: "auto", color: theme.colors.onPrimaryContainer }}
            >
              مباشر
            </Text>
          )}
        </View>
      )}

      <Card.Content style={{ paddingVertical: 10 }}>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {hint}
        </Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  brandHeader: { backgroundColor: BRAND, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  hero: { backgroundColor: BRAND, borderRadius: 20, padding: 16 },
  heroStage: { color: "rgba(255,255,255,0.9)", fontSize: 12, fontWeight: "700", textAlign: "left" },
  heroTime: { color: "#fff", fontSize: 40, fontWeight: "900", writingDirection: "ltr" },
  heroSmall: { color: "rgba(255,255,255,0.9)", fontSize: 11, textAlign: "left" },
  riderCard: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, borderWidth: 1, padding: 10 },
  riderIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(29,78,216,0.1)", alignItems: "center", justifyContent: "center" },
  callBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: BRAND, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { borderRadius: 16 },
  map: { width: "100%", height: 210 },
  etaBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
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
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});

/** True when the object carries real numeric coordinates (null/""/NaN rejected). */
function okPoint(p?: { lat?: unknown; lng?: unknown } | null): boolean {
  const ok = (v: unknown) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  return Boolean(p && ok(p.lat) && ok(p.lng));
}

/** Store pin: accepts flat lat/lng or the server's GeoJSON `location.coordinates` ([lng, lat]). */
function storeLatLng(s: unknown): { lat?: number; lng?: number } | null {
  if (!s || typeof s !== "object") return null;
  const o = s as { lat?: number; lng?: number; location?: { coordinates?: unknown[] } };
  if (okPoint(o)) return { lat: Number(o.lat), lng: Number(o.lng) };
  const c = o.location?.coordinates;
  if (Array.isArray(c) && c.length >= 2) return { lng: Number(c[0]), lat: Number(c[1]) };
  return null;
}
