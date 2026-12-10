import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { AppImage } from "@/components/AppImage";
import { PressableScale } from "@/components/PressableScale";
import { FOOD_CATEGORIES } from "@/lib/sections";
import { appContentQuery } from "@/lib/app-content";
import { fetchFlashDeals } from "@/lib/flash";
import { storeQuery } from "@/lib/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatEGP } from "@/lib/format";
import { ACCENT, BRAND, BRAND_ON } from "@/lib/theme";
import { elevation, iconSize, radii, space, TAP_TARGET, textStartAlign, typeScale } from "@/lib/design-tokens";
import { usePrefs } from "@/lib/prefs";
import type { Store } from "@/lib/types";
import { dirIcon } from "@/lib/direction";

type HomeOffer = { id: string; title: string; image: string; storeId: string; storeName: string | null; price: number | null; oldPrice: number | null };

export function HomeDiscovery({ stores, category, onCategory }: { stores: Store[]; category: string; onCategory: (id: string) => void }) {
  const c = useTheme().colors;
  const { language } = usePrefs();
  const align = textStartAlign(language);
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
      <Text style={[styles.heading, { color: c.onSurface, textAlign: align }]}>نفسك في إيه النهارده؟</Text>
      <Pressable onPress={() => router.push("/categories")} accessibilityRole="button" style={styles.allBtn}>
        <Text style={[typeScale.caption, { color: c.primary }]}>الكل</Text>
        <MaterialCommunityIcons name={dirIcon("chevron-left")} size={iconSize.inline} color={c.primary} />
      </Pressable>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {FOOD_CATEGORIES.map(cat => <PressableScale key={cat.id} accessibilityRole="button" accessibilityLabel={cat.name} accessibilityState={{ selected: category === cat.id }} onPress={() => onCategory(category === cat.id ? "" : cat.id)} style={styles.food}>
        <View style={[styles.foodImage, { borderColor: category === cat.id ? c.primary : c.outlineVariant }]}><Image source={cat.image} contentFit="cover" style={StyleSheet.absoluteFill} /></View>
        <Text style={[styles.foodLabel, { color: category === cat.id ? c.primary : c.onSurface }]}>{cat.name}</Text>
      </PressableScale>)}
    </ScrollView>
    <View style={[styles.head, { marginTop: space.section }]}>
      <Text style={[styles.heading, { color: c.onSurface, textAlign: align }]}>عروض اليوم</Text>
      {offers.length > 6 ? (
        <Pressable onPress={() => setAll(v => !v)} accessibilityRole="button" style={styles.allBtn}>
          <Text style={[typeScale.caption, { color: c.primary }]}>{all ? "عرض أقل" : "الكل"}</Text>
          <MaterialCommunityIcons name={dirIcon("chevron-left")} size={iconSize.inline} color={c.primary} />
        </Pressable>
      ) : (
        <MaterialCommunityIcons name="tag-outline" size={iconSize.nav} color={c.onSurfaceVariant} />
      )}
    </View>
    {offersPending ? <View style={styles.row}><View style={[styles.placeholder, { backgroundColor: c.surfaceVariant, width: Math.min(288, width * .8) }]} /></View>
      : offersFailed ? <View style={styles.empty}><Text style={[typeScale.body, { color: c.onSurfaceVariant }]}>تعذر تحميل العروض</Text><Button textColor={c.primary} onPress={() => { void content.refetch(); void live.refetch(); }}>إعادة المحاولة</Button></View>
      : offers.length === 0 ? <Text style={[styles.emptyText, { color: c.onSurfaceVariant, textAlign: align }]}>مفيش عروض دلوقتي</Text>
      : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {(all ? offers : offers.slice(0, 6)).map(p => {
          const store = stores.find(s => s._id === p.storeId);
          return <PressableScale key={p.id} accessibilityRole="button" accessibilityLabel={p.title} onPress={() => router.push(`/store/${p.storeId}`)} style={[styles.offer, { width: Math.min(288, width * .8), backgroundColor: c.surface, borderColor: c.outlineVariant }]}>
            <View style={styles.offerBar}><Text style={styles.brand}>AHO</Text><MaterialCommunityIcons name="tag-outline" size={iconSize.inline} color={ACCENT} /></View>
            <View style={styles.offerImage}><AppImage uri={p.image} contentFit="contain" style={StyleSheet.absoluteFill} decorative /></View>
            <View style={[styles.offerInfo, { borderTopColor: c.outlineVariant }]}>
              <Text numberOfLines={2} style={[styles.offerTitle, { color: c.onSurface, textAlign: align }]}>{p.title}</Text>
              {(store?.name || p.storeName) && <Text numberOfLines={1} style={[typeScale.caption, { color: c.onSurfaceVariant, textAlign: align }]}>{store?.name || p.storeName}</Text>}
              {p.price !== null && <View style={styles.prices}><Text style={[styles.price, { color: c.primary }]}>{formatEGP(p.price)}</Text>{p.oldPrice !== null && p.oldPrice > p.price && <Text style={[styles.oldPrice, { color: c.onSurfaceVariant }]}>{formatEGP(p.oldPrice)}</Text>}</View>}
            </View>
          </PressableScale>;
        })}
      </ScrollView>}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { marginTop: space.section, paddingTop: space.xl, borderTopWidth: 1 },
  head: { paddingHorizontal: space.screen, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm, marginBottom: space.md },
  heading: { ...typeScale.sectionTitle, flexShrink: 1 },
  allBtn: { minHeight: TAP_TARGET, flexDirection: "row", alignItems: "center", gap: space.xs, paddingHorizontal: space.sm, borderRadius: radii.button },
  row: { paddingHorizontal: space.screen, paddingBottom: space.sm, gap: space.lg },
  food: { width: 96, gap: space.sm, alignItems: "center" },
  foodImage: { width: 96, height: 96, borderWidth: 2, borderRadius: radii.card, overflow: "hidden" },
  foodLabel: { ...typeScale.caption, textAlign: "center" },
  offer: { borderRadius: radii.card, borderWidth: 1, overflow: "hidden", ...elevation.card },
  offerBar: { backgroundColor: BRAND, paddingHorizontal: space.md, paddingVertical: space.sm, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { ...typeScale.caption, color: BRAND_ON },
  offerImage: { aspectRatio: 8 / 5, width: "100%" },
  offerInfo: { padding: space.md, gap: space.xs, borderTopWidth: 1 },
  offerTitle: { ...typeScale.body },
  prices: { flexDirection: "row", gap: space.sm, alignItems: "center", flexWrap: "wrap" },
  price: { ...typeScale.body },
  oldPrice: { ...typeScale.caption, textDecorationLine: "line-through" },
  placeholder: { height: 240, borderRadius: radii.card },
  empty: { paddingHorizontal: space.screen, flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
  emptyText: { ...typeScale.body, paddingHorizontal: space.screen, paddingVertical: space.lg },
});
