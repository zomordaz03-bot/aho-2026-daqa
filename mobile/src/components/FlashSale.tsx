import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIsFocused } from "@react-navigation/native";
import { storeQuery } from "@/lib/queries";
import { MaterialCommunityIcons } from "@/components/Icon";
import { productPhoto } from "@/lib/pharmacy-images";
import { AppImage } from "@/components/AppImage";
import { Skeleton } from "@/components/States";
import { fetchFlashDeals, nextDeadline, type FlashDeal } from "@/lib/flash";
import { formatEGP } from "@/lib/format";
import { cart, useAllBaskets } from "@/lib/cart";
import type { Product } from "@/lib/types";
import { ACCENT, ACCENT_CONTAINER, ACCENT_ON, BRAND } from "@/lib/theme";
import { useAppContent } from "@/lib/app-content";
import { contentFlashDeals } from "@/lib/app-content-contract";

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
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View style={styles.zap}>
          <Text style={{ color: "#fff", fontWeight: "900", fontSize: 13 }}>AHO</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={[styles.row, { gap: 4 }]}>
            <Text style={styles.title} numberOfLines={1}>عروض النهارده</Text>
            <MaterialCommunityIcons name="lightning-bolt" size={24} color={ACCENT} />
          </View>
          <Text style={styles.sub}>
            عروض لفترة محدودة{countdown && !managed.length && <> · <Text style={styles.hl}>{countdown[0]}:{countdown[1]}:{countdown[2]}</Text></>}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push({ pathname: "/flash-sale", params: { stores: ids.join(",") } } as never)}
          hitSlop={10}
          style={({ pressed }) => [styles.arrow, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="عرض كل عروض Flash Sale"
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color="#0F172A" />
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
        {q.isLoading && !managed.length
          ? [0, 1, 2].map((i) => <Skeleton key={i} width={150} height={220} radius={16} />)
          : deals.map((d) => <DealCard key={`${d.storeId}-${d.id}`} deal={d} />)}
      </ScrollView>
    </View>
  );
}

export function DealCard({ deal }: { deal: FlashDeal }) {
  const router = useRouter();
  const qc = useQueryClient();
  const baskets = useAllBaskets();
  const qty = baskets.baskets.find((b) => b.storeId === deal.storeId)?.lines.filter((l) => l.productId === deal.id).reduce((n, l) => n + l.quantity, 0) ?? 0;
  const add = () => {
    if (!deal.storeId) return;
    cart.add({ _id: deal.storeId, name: deal.storeName || "المتجر" } as never, { _id: deal.id, name: deal.title, price: deal.price, image: deal.image } as Product);
  };
  return (
    <Pressable
      onPressIn={() => { if (deal.storeId) void qc.prefetchQuery(storeQuery(deal.storeId)); }}
      onPress={() => deal.storeId && router.push(`/store/${deal.storeId}`)}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`${deal.title} ${formatEGP(deal.price)}`}
    >
      <View style={styles.imgBox}>
        <AppImage {...productPhoto({ name: deal.title, image: deal.image })} fallback={FALLBACK} style={styles.img} contentFit="contain" />
        {deal.discount > 0 && <Text style={styles.badge}>وفّر {deal.discount}%</Text>}
        {!deal.id.startsWith("cms-") && <Pressable onPress={add} hitSlop={6} style={[styles.plus, qty > 0 && { backgroundColor: BRAND }]} accessibilityRole="button" accessibilityLabel={`أضف ${deal.title} للسلة`}>
          {qty > 0 ? <Text style={{ color: "#fff", fontWeight: "900", fontSize: 16 }}>{qty}</Text> : <MaterialCommunityIcons name="plus" size={24} color={BRAND} />}
        </Pressable>}
      </View>
      <Text numberOfLines={2} style={styles.name}>{deal.title}</Text>
      <Text style={styles.price}><Text style={styles.hl}>{formatEGP(deal.price)}</Text></Text>
      {deal.oldPrice > deal.price && <Text style={styles.old}>{formatEGP(deal.oldPrice)}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, backgroundColor: ACCENT_CONTAINER, paddingVertical: 16 },
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center" },
  zap: { width: 48, height: 48, borderRadius: 12, backgroundColor: BRAND, alignItems: "center", justifyContent: "center" },
  title: { color: "#0F172A", fontSize: 24, fontWeight: "900" },
  sub: { color: "#334155", fontSize: 13, textAlign: "left" },
  hl: { backgroundColor: ACCENT_CONTAINER, fontWeight: "800", color: ACCENT_ON },
  arrow: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  list: { gap: 12, paddingHorizontal: 16, paddingTop: 14 },
  card: { width: 150 },
  imgBox: { width: 150, height: 150, borderRadius: 16, backgroundColor: "#fff", overflow: "hidden", alignItems: "center", justifyContent: "center" },
  img: { width: 130, height: 120 },
  badge: { position: "absolute", top: 8, end: 8, backgroundColor: ACCENT, color: "#0F172A", fontSize: 12, fontWeight: "900", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: "hidden" },
  plus: { position: "absolute", bottom: 8, start: 8, width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", elevation: 3, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  name: { marginTop: 8, fontSize: 14, fontWeight: "700", color: "#0F172A", textAlign: "left", lineHeight: 20 },
  price: { marginTop: 4, fontSize: 15, fontWeight: "900", color: "#0F172A", textAlign: "left" },
  old: { fontSize: 12, color: "#64748B", textDecorationLine: "line-through", textAlign: "left" },
});
