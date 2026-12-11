import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import { ConfirmDialog } from "@/components/AppDialog";
import { cart, useAllBaskets } from "@/lib/cart";
import { latestDelivered, openBasketSummary, orderStore, planReorder, type ReorderPlan } from "@/lib/home-strips";
import { LIVE_STRIP_GAP, LIVE_STRIP_HEIGHT, useLiveOrders } from "@/lib/live-strip";
import { meQuery, ordersQuery, storeProductsQuery } from "@/lib/queries";
import { arabicDigits, formatEGP } from "@/lib/format";
import { elevation, iconSize, radii, space, TAP_TARGET, typeScale } from "@/lib/design-tokens";
import type { Store } from "@/lib/types";
import { dirIcon } from "@/lib/direction";
import { ACCENT, ACCENT_ON } from "@/lib/brand-colors";

/** Home-only cards: "اطلب تاني" and the open basket (pinned strip only when no live order). */
export function HomeStrips() {
  return (
    <View style={{ gap: space.md, paddingHorizontal: space.screen }}>
      <OpenBasket />
      <ReorderCard />
    </View>
  );
}

function OpenBasket() {
  const all = useAllBaskets();
  const live = useLiveOrders().length > 0;
  const router = useRouter();
  const c = useTheme().colors;
  const s = openBasketSummary(all.baskets);
  // No live order: the basket is pinned above the tab bar instead (OpenBasketStrip).
  if (!s || !live) return null;
  const go = () => {
    if (s.basket.storeId) cart.setActive(s.basket.storeId);
    router.push("/(tabs)/basket");
  };
  return (
    <View style={[styles.card, live ? null : { borderColor: c.primary }, { backgroundColor: c.surface }]}>
      <MaterialCommunityIcons name="basket-outline" size={iconSize.nav} color={c.primary} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={[styles.title, { color: c.onSurface }]}>
          {`عندك سلة من ${s.basket.storeName ?? "متجر"} · ${arabicDigits(s.count)} أصناف`}
        </Text>
        {s.others > 0 && <Text style={[styles.sub, { color: c.onSurfaceVariant }]}>{`+ ${arabicDigits(s.others)} سلال تانية`}</Text>}
      </View>
      <Button mode="contained" compact buttonColor={ACCENT} textColor={ACCENT_ON} onPress={go} contentStyle={{ minHeight: TAP_TARGET }}>كمّل الطلب</Button>
    </View>
  );
}

/** Open basket pinned just above the floating tab bar on Home, only when no live order strip is showing. */
export function OpenBasketStrip() {
  const all = useAllBaskets();
  const live = useLiveOrders().length > 0;
  const router = useRouter();
  const c = useTheme().colors;
  const s = openBasketSummary(all.baskets);
  if (!s || live) return null;
  const go = () => {
    if (s.basket.storeId) cart.setActive(s.basket.storeId);
    router.push("/(tabs)/basket");
  };
  return (
    <Pressable onPress={go} accessibilityRole="button" style={[styles.strip, { backgroundColor: c.surface, borderColor: c.primary }]}>
      <MaterialCommunityIcons name="basket-outline" size={iconSize.nav} color={c.primary} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={[styles.title, { color: c.onSurface }]}>
          {`عندك سلة من ${s.basket.storeName ?? "متجر"} · ${arabicDigits(s.count)} أصناف`}
        </Text>
        {s.others > 0 && <Text numberOfLines={1} style={[styles.sub, { color: c.onSurfaceVariant }]}>{`+ ${arabicDigits(s.others)} سلال تانية`}</Text>}
      </View>
      <Text style={[styles.title, { color: c.primary }]}>كمّل الطلب</Text>
      <MaterialCommunityIcons name={dirIcon("chevron-left")} size={iconSize.nav} color={c.primary} />
    </Pressable>
  );
}

function ReorderCard() {
  const me = useQuery(meQuery());
  const orders = useQuery({ ...ordersQuery(), enabled: me.isSuccess });
  const qc = useQueryClient();
  const router = useRouter();
  const c = useTheme().colors;
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<ReorderPlan | null>(null);
  const order = latestDelivered(orders.data);
  if (!order) return null;
  const store = orderStore(order);
  const populated = typeof order.storeId === "object" ? (order.storeId as Store) : null;
  const summary = order.items.slice(0, 3).map((i) => `${arabicDigits(i.quantity)}× ${i.name}`).join("، ");

  const apply = (plan: ReorderPlan) => {
    const s = { _id: store.id, name: store.name, deliveryFee: populated?.deliveryFee ?? 0 };
    for (const l of plan.add) cart.add(s, l.product, l.quantity, l.options, l.extra);
    if (plan.add.length) cart.setActive(store.id);
    setPending(null);
    router.push("/(tabs)/basket");
  };
  const start = async () => {
    setBusy(true);
    try {
      const catalogue = await qc.fetchQuery(storeProductsQuery(store.id));
      const plan = planReorder(order, catalogue ?? []);
      if (plan.unavailable.length || plan.changed.length) setPending(plan);
      else apply(plan);
    } finally {
      setBusy(false);
    }
  };
  const body = pending
    ? [
        pending.unavailable.length ? `أصناف مش متاحة دلوقتي: ${pending.unavailable.join("، ")}` : "",
        pending.changed.length ? `أسعار اتغيرت: ${pending.changed.map((l) => `${l.product.name} ${formatEGP(l.unit)}`).join("، ")}` : "",
      ].filter(Boolean).join("\n")
    : "";

  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      {populated?.logo ? <Image source={{ uri: populated.logo }} style={styles.logo} /> : <MaterialCommunityIcons name="history" size={iconSize.nav} color={c.primary} />}
      <Pressable style={{ flex: 1 }} onPress={() => router.push(`/order/${order._id}`)} accessibilityRole="button">
        <Text numberOfLines={1} style={[styles.title, { color: c.onSurface }]}>{store.name || "طلبك الأخير"}</Text>
        <Text numberOfLines={1} style={[styles.sub, { color: c.onSurfaceVariant }]}>{summary}</Text>
        <Text style={[styles.sub, { color: c.onSurface }]}>{formatEGP(order.total)}</Text>
      </Pressable>
      <Button mode="contained" compact loading={busy} disabled={busy} onPress={start} contentStyle={{ minHeight: TAP_TARGET }}>اطلب تاني</Button>
      <ConfirmDialog
        visible={!!pending}
        title="قبل ما نكمّل"
        body={body}
        cancelLabel="إلغاء"
        confirmLabel="كمّل"
        onDismiss={() => setPending(null)}
        onConfirm={() => pending && apply(pending)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radii.card, borderWidth: StyleSheet.hairlineWidth, borderColor: "transparent", ...elevation.card },
  strip: { alignSelf: "center", width: "100%", maxWidth: 448, height: LIVE_STRIP_HEIGHT, marginBottom: LIVE_STRIP_GAP, borderRadius: radii.card, borderWidth: 1, paddingHorizontal: space.md, flexDirection: "row", alignItems: "center", gap: space.sm, ...elevation.floating },
  logo: { width: 44, height: 44, borderRadius: 22 },
  title: { ...typeScale.body, fontFamily: typeScale.storeName.fontFamily },
  sub: { ...typeScale.caption },
});
