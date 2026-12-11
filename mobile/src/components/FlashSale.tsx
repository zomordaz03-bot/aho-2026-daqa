import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIsFocused } from "@react-navigation/native";
import { storeQuery } from "@/lib/queries";
import { MaterialCommunityIcons } from "@/components/Icon";
import { productPhoto } from "@/lib/pharmacy-images";
import { AppImage } from "@/components/AppImage";
import { PressableScale } from "@/components/PressableScale";
import { Skeleton } from "@/components/States";
import { fetchFlashDeals, nextDeadline, type FlashDeal } from "@/lib/flash";
import { formatEGP } from "@/lib/format";
import { cart, useAllBaskets } from "@/lib/cart";
import type { Product } from "@/lib/types";
import { ACCENT, ACCENT_ON, BRAND } from "@/lib/theme";
import { elevation, iconSize, radii, space, TAP_TARGET, textStartAlign, typeScale } from "@/lib/design-tokens";
import { usePrefs } from "@/lib/prefs";
import { useAppContent } from "@/lib/app-content";
import { contentFlashDeals } from "@/lib/app-content-contract";
import { dirIcon } from "@/lib/direction";

const FALLBACK = "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=70";

function useCountdown(endsAt?: string, active = true) {
  const [deadline, setDeadline] = useState<number | null>(() => nextDeadline(endsAt));
  const [now, setNow] = useState(Date.now());
  useEffect(() => setDeadline(nextDeadline(endsAt)), [endsAt]);
  useEffect(() => {
    if (!active || deadline === null) return;
    const t = setInterval(() => {
      const n = Date.now();
      if (deadline - n <= 0) setDeadline(null);
      setNow(n);
    }, 1000);
    return () => clearInterval(t);
  }, [deadline, active]);
  if (deadline === null) return null;
  const total = Math.max(0, Math.floor((deadline - now) / 1000));
  const pad = (v: number) => String(v).padStart(2, "0");
  return [pad(Math.floor(total / 3600)), pad(Math.floor((total % 3600) / 60)), pad(total % 60)];
}

/** "فلاش سيل ⚡" strip — same content, countdown and look as the website home. */
export function FlashSale({ storeIds }: { storeIds: string[] }) {
  const router = useRouter();
  const qc = useQueryClient();
  const focused = useIsFocused();
  const theme = useTheme();
  const c = theme.colors;
  const { language } = usePrefs();
  const align = textStartAlign(language);
  const managed = contentFlashDeals(useAppContent("flash_deal"));
  const ids = storeIds.filter(Boolean).slice(0, 3);
  const q = useQuery({
    queryKey: ["flash-deals", ids],
    queryFn: () => fetchFlashDeals(ids, (id) => qc.fetchQuery(storeQuery(id))),
    enabled: focused && !managed.length && ids.length > 0,
    staleTime: 2 * 60_000,
    refetchInterval: focused && !managed.length ? 5 * 60_000 : false,
    retry: 1,
  });
  // Deals added from the content dashboard take over the strip; otherwise live store offers.
  const deals = managed.length ? managed : (q.data ?? []);
  const countdown = useCountdown(deals[0]?.endsAt, focused && !managed.length && deals.length > 0);

  if (!managed.length && (!ids.length || q.isError || (!q.isLoading && deals.length === 0))) return null;

  return (
    <View style={[styles.wrap, { backgroundColor: c.secondaryContainer }]}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <View style={[styles.row, { gap: 4 }]}>
            <Text style={[styles.title, { color: c.onSurface, textAlign: align }]} numberOfLines={1}>عروض النهارده</Text>
            <MaterialCommunityIcons name="lightning-bolt-outline" size={iconSize.nav} color={ACCENT} />
          </View>
          <Text style={[styles.sub, { color: c.onSurfaceVariant, textAlign: align }]}>
            عروض لفترة محدودة{countdown && !managed.length && <> · <Text style={[styles.hl, { color: c.onSecondaryContainer }]}>{countdown[0]}:{countdown[1]}:{countdown[2]}</Text></>}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push({ pathname: "/flash-sale", params: { stores: ids.join(",") } } as never)}
          style={({ pressed }) => [styles.allBtn, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="عرض كل عروض Flash Sale"
        >
          <Text style={[typeScale.caption, { color: c.primary }]}>الكل</Text>
          <MaterialCommunityIcons name={dirIcon("chevron-left")} size={iconSize.inline} color={c.primary} />
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
        {q.isLoading && !managed.length
          ? [0, 1, 2].map((i) => <Skeleton key={i} width={150} height={220} radius={radii.card} />)
          : deals.map((d) => <DealCard key={`${d.storeId}-${d.id}`} deal={d} />)}
      </ScrollView>
    </View>
  );
}

export function DealCard({ deal }: { deal: FlashDeal }) {
  const router = useRouter();
  const qc = useQueryClient();
  const baskets = useAllBaskets();
  const c = useTheme().colors;
  const { language } = usePrefs();
  const align = textStartAlign(language);
  const qty = baskets.baskets.find((b) => b.storeId === deal.storeId)?.lines.filter((l) => l.productId === deal.id).reduce((n, l) => n + l.quantity, 0) ?? 0;
  const add = () => {
    if (!deal.storeId) return;
    cart.add({ _id: deal.storeId, name: deal.storeName || "المتجر" } as never, { _id: deal.id, name: deal.title, price: deal.price, image: deal.image } as Product);
  };
  return (
    <PressableScale
      onPressIn={() => { if (deal.storeId) void qc.prefetchQuery(storeQuery(deal.storeId)); }}
      onPress={() => deal.storeId && router.push(`/store/${deal.storeId}`)}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`${deal.title} ${formatEGP(deal.price)}`}
    >
      <View style={[styles.imgBox, { backgroundColor: c.surface }]}>
        <AppImage {...productPhoto({ name: deal.title, image: deal.image })} fallback={FALLBACK} style={styles.img} contentFit="contain" />
        {deal.discount > 0 && <Text style={styles.badge}>وفّر {deal.discount}%</Text>}
        {!deal.id.startsWith("cms-") && <Pressable onPress={add} style={[styles.plus, { backgroundColor: qty > 0 ? BRAND : c.surface }]} accessibilityRole="button" accessibilityLabel={`أضف ${deal.title} للسلة`}>
          {qty > 0 ? <Text style={[typeScale.body, { color: "#fff" }]}>{qty}</Text> : <MaterialCommunityIcons name="plus" size={iconSize.inline} color={c.primary} />}
        </Pressable>}
      </View>
      <Text numberOfLines={2} style={[styles.name, { color: c.onSurface, textAlign: align }]}>{deal.title}</Text>
      <Text style={[styles.price, { color: c.onSurface, textAlign: align }]}>{formatEGP(deal.price)}</Text>
      {deal.oldPrice > deal.price && <Text style={[styles.old, { color: c.onSurfaceVariant, textAlign: align }]}>{formatEGP(deal.oldPrice)}</Text>}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: space.section, paddingVertical: space.lg },
  head: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.screen },
  row: { flexDirection: "row", alignItems: "center" },
  title: { ...typeScale.sectionTitle },
  sub: { ...typeScale.caption },
  hl: { ...typeScale.caption },
  allBtn: { minHeight: TAP_TARGET, flexDirection: "row", alignItems: "center", gap: space.xs, paddingHorizontal: space.sm, borderRadius: radii.button },
  list: { gap: space.md, paddingHorizontal: space.screen, paddingTop: space.md },
  card: { width: 150 },
  imgBox: { width: 150, height: 150, borderRadius: radii.card, overflow: "hidden", alignItems: "center", justifyContent: "center", ...elevation.card },
  img: { width: 130, height: 120 },
  badge: { position: "absolute", top: space.sm, end: space.sm, backgroundColor: ACCENT, color: ACCENT_ON, ...typeScale.caption, paddingHorizontal: space.sm, paddingVertical: space.xs, borderRadius: radii.badge, overflow: "hidden" },
  plus: { position: "absolute", bottom: space.xs, start: space.xs, width: TAP_TARGET, height: TAP_TARGET, borderRadius: 22, alignItems: "center", justifyContent: "center", ...elevation.card },
  name: { marginTop: space.sm, ...typeScale.body },
  price: { marginTop: space.xs, ...typeScale.body },
  old: { ...typeScale.caption, textDecorationLine: "line-through" },
});
