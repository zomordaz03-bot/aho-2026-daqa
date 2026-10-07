import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@/components/Icon";
import { AppImage } from "@/components/AppImage";
import { Skeleton } from "@/components/States";
import { fetchFlashDeals, nextDeadline, type FlashDeal } from "@/lib/flash";
import { formatEGP } from "@/lib/format";
import { ACCENT, BRAND } from "@/lib/theme";

const FALLBACK = "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=70";

function useCountdown(endsAt?: string) {
  const [deadline, setDeadline] = useState(() => nextDeadline(endsAt));
  const [now, setNow] = useState(Date.now());
  useEffect(() => setDeadline(nextDeadline(endsAt)), [endsAt]);
  useEffect(() => {
    const t = setInterval(() => {
      const n = Date.now();
      if (deadline - n <= 0) setDeadline(nextDeadline(undefined, n));
      setNow(n);
    }, 1000);
    return () => clearInterval(t);
  }, [deadline]);
  const total = Math.max(0, Math.floor((deadline - now) / 1000));
  const pad = (v: number) => String(v).padStart(2, "0");
  return [pad(Math.floor(total / 3600)), pad(Math.floor((total % 3600) / 60)), pad(total % 60)];
}

/** "فلاش سيل ⚡" strip — same content, countdown and look as the website home. */
export function FlashSale({ storeIds }: { storeIds: string[] }) {
  const ids = storeIds.filter(Boolean).slice(0, 3);
  const q = useQuery({
    queryKey: ["flash-deals", ids],
    queryFn: () => fetchFlashDeals(ids),
    enabled: ids.length > 0,
    staleTime: 2 * 60_000,
    refetchInterval: 5 * 60_000,
    retry: 1,
  });
  const deals = q.data ?? [];
  const [h, m, s] = useCountdown(deals[0]?.endsAt);

  if (!ids.length || q.isError || (!q.isLoading && deals.length === 0)) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View style={styles.row}>
          <View style={styles.zap}>
            <MaterialCommunityIcons name="lightning-bolt" size={20} color="#fff" />
          </View>
          <View>
            <Text style={styles.title}>فلاش سيل ⚡</Text>
            <Text style={styles.sub}>عروض محدودة تنتهي قريب</Text>
          </View>
        </View>
        <View style={[styles.row, { direction: "ltr" }]}>
          <MaterialCommunityIcons name="timer-outline" size={16} color="rgba(255,255,255,0.9)" />
          {[h, m, s].map((v, i) => (
            <View key={i} style={styles.row}>
              {i > 0 && <Text style={{ color: "rgba(255,255,255,0.7)" }}>:</Text>}
              <Text style={styles.time}>{v}</Text>
            </View>
          ))}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
        {q.isLoading
          ? [0, 1, 2].map((i) => <Skeleton key={i} width={150} height={190} radius={16} />)
          : deals.map((d) => <DealCard key={`${d.storeId}-${d.id}`} deal={d} />)}
      </ScrollView>
    </View>
  );
}

function DealCard({ deal }: { deal: FlashDeal }) {
  const c = useTheme().colors;
  const router = useRouter();
  const pct = Math.round((deal.sold / Math.max(1, deal.total)) * 100);
  return (
    <Pressable
      onPress={() => deal.storeId && router.push(`/store/${deal.storeId}`)}
      style={[styles.card, { backgroundColor: c.surface }]}
      accessibilityRole="button"
      accessibilityLabel={`${deal.title} ${formatEGP(deal.price)}`}
    >
      <View>
        <AppImage uri={deal.image} fallback={FALLBACK} style={styles.img} />
        {deal.discount > 0 && <Text style={styles.badge}>-{deal.discount}%</Text>}
      </View>
      <View style={{ padding: 10, gap: 4 }}>
        <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: "700", color: c.onSurface, textAlign: "left" }}>{deal.title}</Text>
        {!!deal.storeName && <Text numberOfLines={1} style={{ fontSize: 11, color: c.onSurfaceVariant, textAlign: "left" }}>{deal.storeName}</Text>}
        <View style={styles.row}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: BRAND }}>{formatEGP(deal.price)}</Text>
          {deal.oldPrice > deal.price && (
            <Text style={{ fontSize: 11, color: c.onSurfaceVariant, textDecorationLine: "line-through" }}>{formatEGP(deal.oldPrice)}</Text>
          )}
        </View>
        <View style={[styles.bar, { backgroundColor: c.surfaceVariant }]}>
          <View style={{ width: `${pct}%`, height: "100%", backgroundColor: ACCENT, borderRadius: 99 }} />
        </View>
        <Text style={{ fontSize: 10, fontWeight: "600", color: c.onSurfaceVariant, textAlign: "left" }}>اتباع {deal.sold} من {deal.total}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 20, borderRadius: 24, backgroundColor: BRAND, overflow: "hidden" },
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 16, paddingTop: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  zap: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontSize: 16, fontWeight: "800", textAlign: "left" },
  sub: { color: "rgba(255,255,255,0.8)", fontSize: 11, textAlign: "left" },
  time: { minWidth: 32, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.25)", paddingHorizontal: 6, paddingVertical: 3, textAlign: "center", color: "#fff", fontWeight: "800", fontSize: 14 },
  list: { gap: 12, padding: 16 },
  card: { width: 150, borderRadius: 16, overflow: "hidden" },
  img: { width: 150, height: 96 },
  badge: { position: "absolute", top: 8, right: 8, backgroundColor: ACCENT, color: "#fff", fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, overflow: "hidden" },
  bar: { height: 6, borderRadius: 99, overflow: "hidden", marginTop: 2 },
});
