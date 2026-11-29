import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { AppImage } from "@/components/AppImage";
import { FOOD_CATEGORIES } from "@/lib/sections";
import { appContentQuery } from "@/lib/app-content";
import { fetchFlashDeals } from "@/lib/flash";
import { storeQuery } from "@/lib/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatEGP } from "@/lib/format";
import { ACCENT, BRAND, BRAND_ON } from "@/lib/theme";
import type { Store } from "@/lib/types";

type HomeOffer = { id: string; title: string; image: string; storeId: string; storeName: string | null; price: number | null; oldPrice: number | null };

export function HomeDiscovery({ stores, category, onCategory }: { stores: Store[]; category: string; onCategory: (id: string) => void }) {
  const c = useTheme().colors;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const [all, setAll] = useState(false);
  const content = useQuery(appContentQuery());
  const managed: HomeOffer[] = (content.data ?? [])
    .filter((p) => (p.section === "discover" || p.section === "flash_deal") && p.storeId && p.image)
    .map((p) => ({ id: p.id, title: p.title, image: p.image as string, storeId: p.storeId as string, storeName: p.storeName, price: p.price, oldPrice: p.oldPrice }));
  const storeIds = stores.map((store) => store._id).filter(Boolean).slice(0, 3);
  const live = useQuery({
    queryKey: ["flash-deals", storeIds],
    queryFn: () => fetchFlashDeals(storeIds, (id) => queryClient.fetchQuery(storeQuery(id))),
    enabled: !content.isPending && managed.length === 0 && storeIds.length > 0,
    staleTime: 2 * 60_000,
    refetchInterval: 5 * 60_000,
    retry: 1,
  });
  const liveOffers: HomeOffer[] = (live.data ?? []).filter((deal) => deal.image).map((deal) => ({
    id: `live-${deal.id}`,
    title: deal.title,
    image: deal.image as string,
    storeId: deal.storeId,
    storeName: deal.storeName,
    price: deal.price,
    oldPrice: deal.oldPrice,
  }));
  const offers = managed.length ? managed : liveOffers;
  const offersPending = content.isPending || (managed.length === 0 && storeIds.length > 0 && live.isPending);
  const offersFailed = content.isError && (storeIds.length === 0 || live.isError);

  return <View style={[styles.wrap, { borderTopColor: c.outlineVariant }]}>
    <View style={styles.head}>
      <Text style={[styles.heading, { color: c.onSurface }]}>نفسك في إيه النهارده؟</Text>
      <Button compact textColor={BRAND} onPress={() => router.push("/categories")}>عرض الكل</Button>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {FOOD_CATEGORIES.map(cat => <Pressable key={cat.id} accessibilityRole="button" accessibilityLabel={cat.name} accessibilityState={{ selected: category === cat.id }} onPress={() => onCategory(category === cat.id ? "" : cat.id)} style={styles.food}>
        <View style={[styles.foodImage, { borderColor: category === cat.id ? BRAND : c.outlineVariant }]}><Image source={cat.image} contentFit="cover" style={StyleSheet.absoluteFill} /></View>
        <Text style={[styles.foodLabel, { color: category === cat.id ? BRAND : c.onSurface }]}>{cat.name}</Text>
      </Pressable>)}
    </ScrollView>
    <View style={[styles.head, { marginTop: 28 }]}>
      <Text style={[styles.heading, { color: c.onSurface }]}>عروض اليوم</Text>
      {offers.length > 6 ? <Button compact textColor={BRAND} onPress={() => setAll(v => !v)}>{all ? "عرض أقل" : "عرض الكل"}</Button> : <MaterialCommunityIcons name="tag-outline" size={24} color={BRAND} />}
    </View>
    {offersPending ? <View style={styles.row}><View style={[styles.placeholder, { backgroundColor: c.surfaceVariant, width: Math.min(288, width * .8) }]} /></View>
      : offersFailed ? <View style={styles.empty}><Text style={{ color: c.onSurfaceVariant }}>تعذر تحميل العروض</Text><Button textColor={BRAND} onPress={() => { void content.refetch(); void live.refetch(); }}>إعادة المحاولة</Button></View>
      : offers.length === 0 ? <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>مفيش عروض دلوقتي</Text>
      : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {(all ? offers : offers.slice(0, 6)).map(p => {
          const store = stores.find(s => s._id === p.storeId);
          return <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.title} onPress={() => router.push(`/store/${p.storeId}`)} style={[styles.offer, { width: Math.min(288, width * .8), backgroundColor: c.surface, borderColor: c.outlineVariant }]}>
            <View style={styles.offerBar}><Text style={styles.brand}>AHO</Text><MaterialCommunityIcons name="tag-outline" size={18} color={ACCENT} /></View>
            <View style={styles.offerImage}><AppImage uri={p.image} contentFit="contain" style={StyleSheet.absoluteFill} decorative /></View>
            <View style={[styles.offerInfo, { borderTopColor: c.outlineVariant }]}>
              <Text numberOfLines={2} style={[styles.offerTitle, { color: c.onSurface }]}>{p.title}</Text>
              {(store?.name || p.storeName) && <Text numberOfLines={1} style={{ fontSize: 12, color: c.onSurfaceVariant }}>{store?.name || p.storeName}</Text>}
              {p.price !== null && <View style={styles.prices}><Text style={[styles.price, { color: BRAND }]}>{formatEGP(p.price)}</Text>{p.oldPrice !== null && p.oldPrice > p.price && <Text style={[styles.oldPrice, { color: c.onSurfaceVariant }]}>{formatEGP(p.oldPrice)}</Text>}</View>}
            </View>
          </Pressable>;
        })}
      </ScrollView>}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { marginTop: 28, paddingTop: 24, borderTopWidth: 1 },
  head: { paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 },
  heading: { fontSize: 18, fontWeight: "900", flexShrink: 1, borderStartWidth: 4, borderStartColor: ACCENT, paddingStart: 10, textAlign: "left" },
  row: { paddingHorizontal: 16, paddingBottom: 8, gap: 16 },
  food: { width: 96, gap: 8, alignItems: "center" },
  foodImage: { width: 96, height: 96, borderWidth: 2, borderRadius: 8, overflow: "hidden" },
  foodLabel: { fontSize: 14, fontWeight: "700", textAlign: "center" },
  offer: { borderRadius: 8, borderWidth: 1, overflow: "hidden" },
  offerBar: { backgroundColor: BRAND, paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { color: BRAND_ON, fontSize: 12, fontWeight: "900" },
  offerImage: { aspectRatio: 8 / 5, width: "100%" },
  offerInfo: { padding: 12, gap: 5, borderTopWidth: 1 },
  offerTitle: { fontSize: 14, fontWeight: "800", textAlign: "left" },
  prices: { flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" },
  price: { fontSize: 14, fontWeight: "900" },
  oldPrice: { fontSize: 12, textDecorationLine: "line-through" },
  placeholder: { height: 240, borderRadius: 8 },
  empty: { paddingHorizontal: 16, flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
  emptyText: { fontSize: 14, paddingHorizontal: 16, paddingVertical: 20 },
});
