import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BackHandler, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useTheme } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@/components/Icon";
import { meQuery, storesQuery } from "@/lib/queries";
import { sortStoresByNearest } from "@/lib/nearest-stores";
import { addressesQuery, useSelectedAddress } from "@/lib/addresses";
import { useDetectedLocation } from "@/lib/geo";
import { StoreCard, StoreCardCompact } from "@/components/StoreCard";
import { AppImage } from "@/components/AppImage";
import { storePhoto } from "@/lib/pharmacy-images";
import { PromoPosters } from "@/components/PromoPosters";
import { FlashSale } from "@/components/FlashSale";
import { EmptyState, ErrorState, StoreCardSkeleton } from "@/components/States";
import { ACCENT, BRAND, BRAND_ON, shadow } from "@/lib/theme";
import type { Store, Zone } from "@/lib/types";
import { BackButton } from "@/components/BackButton";
import { Image } from "expo-image";
import { FOOD_CATEGORIES, MAIN_SECTIONS } from "@/lib/sections";
import { useAppContent } from "@/lib/app-content";
import { storeQuery } from "@/lib/queries";
import { useQueries } from "@tanstack/react-query";

// Same filters, categories and banners as the website home page.
const TYPE_OPTIONS = [
  // Built-in icon font, not emoji: emoji on some Android phones blink in and out on re-render.
  { value: "all", label: "الكل", icon: "view-grid-outline" },
  { value: "restaurant", label: "مطاعم", icon: "silverware-fork-knife" },
  { value: "grocery", label: "ماركت", icon: "cart-outline" },
  { value: "pharmacy", label: "صيدليات", icon: "pill" },
  { value: "coffee", label: "كافيهات", icon: "coffee-outline" },
  { value: "other", label: "أخرى", icon: "storefront-outline" },
];


const STORE_FALLBACK = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=600&q=70";

const BANNERS = [
  { id: "b1", title: "كل طلبات البيت في مكان واحد", subtitle: "مطاعم، ماركت وصيدليات لحد باب البيت", color: BRAND, emoji: "🛵", art: require("../../assets/delivery-rider.png") as number },
  { id: "b2", title: "توصيل مجاني اليوم", subtitle: "على جميع المطاعم القريبة منك", cta: "استكشف", color: ACCENT, emoji: "🚀", art: require("../../assets/delivery-courier.png") as number },
];

export default function Home() {
  const queryClient = useQueryClient();
  const focused = useIsFocused();
  const theme = useTheme();
  const c = theme.colors;
  const router = useRouter();
  const { width: winWidth } = useWindowDimensions();
  const storeColumns = winWidth >= 900 ? 3 : winWidth >= 600 ? 2 : 1;
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("");
  const [openOnly, setOpenOnly] = useState(false);

  const insets = useSafeAreaInsets();
  const me = useQuery(meQuery());
  const addresses = useQuery({ ...addressesQuery(), enabled: me.isSuccess });
  const { address } = useSelectedAddress(addresses.data);
  const detected = useDetectedLocation();
  const zone = address && typeof address.zoneId === "object" ? (address.zoneId as Zone) : null;
  const zoneId = zone?._id ?? (typeof address?.zoneId === "string" ? address.zoneId : undefined);

  const query = useQuery(storesQuery({ type: type === "all" ? undefined : type, category: category || undefined }));
  const stores = useMemo(() => {
    const origin = address && Number.isFinite(address.lat) ? address : detected ?? zone;
    const list = sortStoresByNearest(query.data ?? [], origin, zoneId);
    return openOnly ? list.filter((s) => s.isOpen) : list;
  }, [query.data, openOnly, address, detected, zone, zoneId]);

  const activeFilter = type !== "all" || !!category || openOnly;
  const featured = stores.slice(0, 5);
  // Featured row is chosen from the content dashboard; nearby stores fill in until then.
  const managedFeatured = useAppContent("featured_store");
  const featuredDetails = useQueries({ queries: managedFeatured.map((f) => ({
    ...storeQuery(f.storeId ?? ""),
    enabled: focused && !!f.storeId && !stores.some((s) => s._id === f.storeId),
  })) });
  const pinned = managedFeatured.map((f, i) => stores.find((s) => s._id === f.storeId) ?? featuredDetails[i]?.data?.store).filter((x): x is Store => !!x);
  const featuredRow = pinned.length ? pinned : featured;
  const open = (s: Store) => router.push(`/store/${s._id}`);
  const clearFilters = () => {
    setType("all");
    setCategory("");
    setOpenOnly(false);
  };

  const header = (
    <View>
      {!activeFilter && (
        <View style={styles.greeting}>
          <Text style={[styles.h1, { color: c.onSurface }]}>أهلاً {me.data?.name || "بيك"} 👋</Text>
          <Text style={[styles.sub, { color: c.onSurfaceVariant }]}>إيه اللي تحب تطلبه دلوقتي؟</Text>
        </View>
      )}
      {!activeFilter && <PromoPosters />}
      {!activeFilter && <FlashSale storeIds={stores.map((s) => s._id)} />}

      <Section title="ماذا تحب أن تأكل اليوم؟" subtitle="اختر من أفضل الأصناف" onAll={() => router.push("/categories")}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          {FOOD_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <Pressable key={cat.id} onPress={() => setCategory(active ? "" : cat.id)} style={styles.catItem} accessibilityRole="button" accessibilityState={{ selected: active }}>
                <View style={[styles.catCircle, { borderColor: active ? BRAND : "transparent" }]}>
                  <Image source={cat.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />
                </View>
                <Text numberOfLines={1} style={[styles.catLabel, { color: active ? BRAND : c.onSurface }]}>{cat.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </Section>

      {!activeFilter && featuredRow.length > 0 && (
        <View style={{ marginTop: 20 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingBottom: 8 }}>
            {featuredRow.map((s) => (
              <StoreCardCompact key={s._id} store={s} onPress={() => open(s)} />
            ))}
          </ScrollView>
        </View>
      )}

      <Section
        title={activeFilter ? `النتائج (${query.isLoading ? "..." : stores.length})` : "القريب منك"}
        subtitle={activeFilter ? "متاجر مطابقة لبحثك" : "متاجر يمكن أن تصلك بسرعة"}
      />
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={[]}>
      {/* App bar: same AHO blue brand header as every other screen */}
      <View style={[styles.appBar, { paddingTop: insets.top + 8 }]}>
        <View style={styles.addrWrap}>
          <View style={[styles.logoWrap, shadow.card]}>
            <Image source={require("../../assets/logo-tight.png")} style={{ width: 48, height: 48 }} contentFit="cover" accessibilityLabel="AHO" />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={styles.row}>
              <MaterialCommunityIcons name="map-marker" size={12} color={ACCENT} />
              <Text style={[styles.deliverTo, { color: BRAND_ON, opacity: 0.85 }]}>{address ? "التوصيل إلى" : "موقعك الحالي"}</Text>
            </View>
            <Pressable style={styles.row} onPress={() => router.push("/addresses")} accessibilityRole="button">
              <Text numberOfLines={1} style={[styles.zone, { color: BRAND_ON }]}>
                {zone?.nameAr
                  ? `${zone.nameAr}${address?.label ? ` · ${address.label}` : ""}`
                  : address
                    ? address.label || "عنوان محفوظ"
                    : detected?.zoneName
                      ? `${detected.zoneName}${detected.street ? ` · ${detected.street}` : ""}`
                      : "جاري تحديد موقعك..."}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={16} color={BRAND_ON} />
            </Pressable>
          </View>
        </View>
        <View style={styles.row}>
          <SquareButton icon="bell-outline" label="الإشعارات" onPress={() => router.push("/notifications")} />
        </View>
      </View>

      {/* Search */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8, marginBottom: 12 }}>
      <BackButton onPress={() => BackHandler.exitApp()} />
      <Pressable
        onPress={() => router.push("/(tabs)/search")}
        accessibilityRole="search"
        style={[styles.search, { flex: 1, minWidth: 0, marginHorizontal: 0, marginBottom: 0, backgroundColor: c.surface, borderColor: c.outlineVariant }]}
      >
        <MaterialCommunityIcons name="magnify" size={18} color={c.onSurfaceVariant} />
        <Text style={{ color: c.onSurfaceVariant, fontSize: 14, flex: 1, textAlign: "left" }}>ابحث عن متجر أو قسم...</Text>
      </Pressable>
      </View>

      {/* Filter chips */}
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {MAIN_SECTIONS.map((section) => (
            <Pressable key={section.id} accessibilityRole="button" accessibilityLabel={section.name}
              accessibilityState={{ selected: type === section.type }} onPress={() => setType(type === section.type ? "all" : section.type)}
              style={styles.sectionItem}>
              <View style={[styles.sectionPicture, { borderColor: type === section.type ? BRAND : c.outlineVariant }]}>
                <Image source={section.image} contentFit="contain" cachePolicy="memory-disk" style={StyleSheet.absoluteFill} />
              </View>
              <Text numberOfLines={1} style={[styles.catLabel, { color: type === section.type ? BRAND : c.onSurface }]}>{section.name}</Text>
            </Pressable>
          ))}
          <Chip active={type === "all"} onPress={() => setType("all")} label="الكل" icon="view-grid-outline" />
          <Chip active={openOnly} activeColor={ACCENT} onPress={() => setOpenOnly((v) => !v)} label="المفتوح فقط" icon="tune-variant" />
        </ScrollView>
      </View>

      {activeFilter && (
        <View style={[styles.row, { paddingHorizontal: 16, paddingBottom: 4, flexWrap: "wrap", gap: 8 }]}>
          <Pressable onPress={clearFilters} accessibilityRole="button">
            <Text style={{ color: BRAND, fontSize: 11, fontWeight: "700", textDecorationLine: "underline" }}>مسح الكل</Text>
          </Pressable>
        </View>
      )}

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          key={storeColumns}
          numColumns={storeColumns}
          columnWrapperStyle={storeColumns > 1 ? { gap: 12, paddingHorizontal: 16 } : undefined}
          removeClippedSubviews
          initialNumToRender={4}
          maxToRenderPerBatch={6}
          windowSize={7}
          data={query.isLoading ? [] : stores}
          keyExtractor={(s) => s._id}
          ListHeaderComponent={header}
          contentContainerStyle={[{ paddingBottom: 80 }, storeColumns > 1 && { alignSelf: "center", width: "100%", maxWidth: 1200 }]}
          refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => { void query.refetch(); void queryClient.invalidateQueries({ queryKey: ["app-content"] }); }} colors={[BRAND]} />}
          renderItem={({ item }) => (
            <View style={storeColumns > 1 ? { flex: 1 } : { paddingHorizontal: 16 }}>
              <StoreCard store={item} onPress={() => open(item)} />
            </View>
          )}
          ListEmptyComponent={
            query.isLoading ? (
              <View style={{ paddingHorizontal: 16, gap: 4 }}>
                <StoreCardSkeleton />
                <StoreCardSkeleton />
                <StoreCardSkeleton />
              </View>
            ) : (
              <EmptyState
                title={activeFilter ? "لا توجد نتائج مطابقة" : "لا توجد متاجر متاحة"}
                body={activeFilter ? "جرّب كلمة بحث أخرى أو غيّر التصنيف." : `لا توجد متاجر${zone ? ` في ${zone.nameAr}` : ""} حالياً.`}
                actionLabel={activeFilter ? "مسح الفلاتر" : undefined}
                onAction={activeFilter ? clearFilters : undefined}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

function SquareButton({ icon, label, onPress, badge = 0 }: { icon: string; label: string; onPress: () => void; badge?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[styles.square, { backgroundColor: "rgba(255,255,255,0.16)", borderColor: "rgba(255,255,255,0.35)" }]}>
      <MaterialCommunityIcons name={icon as never} size={20} color={BRAND_ON} />
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

function Chip({ label, active, onPress, icon, emoji, activeColor = BRAND }: { label: string; active: boolean; onPress: () => void; icon?: string; emoji?: string; activeColor?: string }) {
  const c = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={[styles.chip, active ? { backgroundColor: activeColor, borderColor: activeColor } : { backgroundColor: c.surface, borderColor: c.outlineVariant }]}
    >
      {icon && <MaterialCommunityIcons name={icon as never} size={16} color={active ? "#fff" : c.onSurface} />}
      {emoji && <Text style={styles.chipEmoji}>{emoji}</Text>}
      {/* Label in its own Text so emoji fallback fonts can't swallow its width on Android. */}
      <Text numberOfLines={1} style={[styles.chipText, { color: active ? "#fff" : c.onSurface }]}>{label}</Text>
    </Pressable>
  );
}

function Section({ title, subtitle, onAll, children }: { title: string; subtitle?: string; onAll?: () => void; children?: ReactNode }) {
  const c = useTheme().colors;
  return (
    <View style={{ marginTop: 24 }}>
      <View style={styles.sectionHead}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.sectionTitle, { color: c.onSurface }]}>{title}</Text>
          {subtitle && <Text style={[styles.sectionSub, { color: c.onSurfaceVariant }]}>{subtitle}</Text>}
        </View>
        <Pressable onPress={onAll} style={styles.row} disabled={!onAll}>
          <Text style={{ color: BRAND, fontSize: 12, fontWeight: "700" }}>الكل</Text>
          <MaterialCommunityIcons name="chevron-left" size={16} color={BRAND} />
        </Pressable>
      </View>
      {children}
    </View>
  );
}

type Slide =
  | { kind: "promo"; id: string; title: string; subtitle: string; cta?: string; color: string; emoji: string; art?: number }
  | { kind: "store"; id: string; store: Store };

function HeroCarousel({ stores, onOpenStore, active }: { stores: Store[]; onOpenStore: (s: Store) => void; active: boolean }) {
  const { width } = useWindowDimensions();
  const slides = useMemo(() => {
    const out: Slide[] = [];
    const storeSlides = stores.slice(0, 5);
    for (let i = 0; i < Math.max(BANNERS.length, storeSlides.length); i++) {
      if (BANNERS[i]) out.push({ kind: "promo", ...BANNERS[i] });
      if (storeSlides[i]) out.push({ kind: "store", id: `s-${storeSlides[i]._id}`, store: storeSlides[i] });
    }
    return out;
  }, [stores]);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const count = slides.length;
  const slideWidth = Math.max(0, width - 32);
  const listRef = useRef<FlatList<Slide>>(null);
  // Manual swipes pause auto-advance briefly so the user's slide isn't yanked away mid-read.
  const pausedUntil = useRef(0);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  const goTo = useCallback(
    (i: number, animated = true) => {
      const next = ((i % count) + count) % count;
      indexRef.current = next;
      setIndex(next);
      listRef.current?.scrollToOffset({ offset: next * slideWidth, animated });
    },
    [count, slideWidth],
  );

  useEffect(() => {
    if (!active || count < 2) return;
    const t = setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      goTo(indexRef.current + 1);
    }, 4000);
    return () => clearInterval(t);
  }, [count, goTo, active]);

  const onScrollEnd = useCallback(
    (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      if (slideWidth <= 0) return;
      // RTL offsets can be negative on some Android builds; abs() normalises both.
      const page = Math.round(Math.abs(e.nativeEvent.contentOffset.x) / slideWidth);
      const clamped = Math.min(count - 1, Math.max(0, page));
      if (clamped !== index) setIndex(clamped);
      pausedUntil.current = Date.now() + 8000;
    },
    [slideWidth, count, index],
  );

  if (count === 0) return null;

  return (
    <View style={{ marginTop: 16, paddingHorizontal: 16 }}>
      <View style={[styles.hero, { height: Math.min(224, width * 0.45) }]}>
        <FlatList
          ref={listRef}
          data={slides}
          keyExtractor={(s) => s.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          getItemLayout={(_, i) => ({ length: slideWidth, offset: slideWidth * i, index: i })}
          initialNumToRender={2}
          windowSize={3}
          renderItem={({ item: s }) => (
            <View style={{ width: slideWidth }}>
              {s.kind === "promo" ? (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: s.color, padding: 20 }]}>
                  <View style={{ maxWidth: "70%", alignItems: "flex-start" }}>
                    <Text style={styles.heroSub}>{s.subtitle}</Text>
                    <Text style={styles.heroTitle}>{s.title}</Text>
                    {s.cta ? (
                      <View style={styles.heroCta}>
                        <Text style={{ color: BRAND, fontSize: 12, fontWeight: "900" }}>{s.cta}</Text>
                      </View>
                    ) : null}
                  </View>
                  {s.art ? (
                    <Image source={s.art} style={styles.heroArt} contentFit="contain" accessible={false} />
                  ) : (
                    <Text style={styles.heroEmoji}>{s.emoji}</Text>
                  )}
                </View>
              ) : (
                <Pressable style={StyleSheet.absoluteFill} onPress={() => onOpenStore(s.store)} accessibilityRole="button" accessibilityLabel={s.store.name}>
                  <AppImage {...storePhoto(s.store)} fallback={STORE_FALLBACK} style={StyleSheet.absoluteFill} priority="high" decorative />
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.4)" }]} />
                  <View style={styles.heroStore}>
                    <AppImage {...storePhoto(s.store, true)} fallback={STORE_FALLBACK} style={styles.heroLogo} decorative />
                    <View style={{ flex: 1, minWidth: 0, alignItems: "flex-start" }}>
                      <Text style={styles.heroSub}>متجر مميز</Text>
                      <Text numberOfLines={1} style={[styles.heroTitle, { fontSize: 18 }]}>{s.store.name}</Text>
                      <View style={styles.row}>
                        <MaterialCommunityIcons name="star" size={12} color={ACCENT} />
                        <Text style={styles.heroMeta}>{s.store.rating?.toFixed(1) || "4.7"} • توصيل سريع</Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              )}
            </View>
          )}
        />
        {count > 1 && (
          <View style={styles.dots} pointerEvents="box-none">
            {slides.map((sl, i) => (
              <Pressable key={sl.id} onPress={() => goTo(i)} hitSlop={6} accessibilityLabel={`شريحة ${i + 1}`}>
                <View style={[styles.dotBar, { width: i === index ? 24 : 6, opacity: i === index ? 1 : 0.55 }]} />
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  appBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, backgroundColor: BRAND, borderBottomWidth: 3, borderBottomColor: ACCENT },
  addrWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minWidth: 0 },
  logoWrap: { backgroundColor: "#fff", borderRadius: 14, overflow: "hidden", width: 48, height: 48 },
  deliverTo: { fontSize: 11, fontWeight: "600" },
  zone: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  square: { width: 44, height: 44, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center", marginStart: 8, ...shadow.card },
  badge: { position: "absolute", top: -4, end: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: ACCENT, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "900" },
  search: { marginHorizontal: 16, marginBottom: 12, height: 48, borderRadius: 16, borderWidth: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, ...shadow.card },
  chips: { gap: 12, paddingHorizontal: 16, paddingBottom: 12, alignItems: "center" },
  sectionItem: { width: 88, alignItems: "center", gap: 7 },
  sectionPicture: { width: 88, height: 88, borderWidth: 2, borderRadius: 8, overflow: "hidden" },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontSize: 12, fontWeight: "700", paddingHorizontal: 2, includeFontPadding: false },
  chipEmoji: { fontSize: 13 },
  greeting: { paddingHorizontal: 20, paddingTop: 8, alignItems: "flex-start" },
  h1: { fontSize: 20, fontWeight: "900" },
  sub: { fontSize: 14, marginTop: 2 },
  hero: { borderRadius: 24, overflow: "hidden", backgroundColor: BRAND, ...shadow.card },
  heroSub: { color: "rgba(255,255,255,0.9)", fontSize: 12, fontWeight: "700" },
  heroTitle: { color: "#fff", fontSize: 20, fontWeight: "900", marginTop: 4 },
  heroCta: { marginTop: 12, backgroundColor: "rgba(255,255,255,0.95)", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6 },
  heroArt: { position: "absolute", bottom: 0, end: 6, width: 124, height: 144 },
  heroEmoji: { position: "absolute", bottom: -12, end: -8, fontSize: 88 },
  heroStore: { position: "absolute", bottom: 16, start: 16, end: 16, flexDirection: "row", alignItems: "center", gap: 12 },
  heroLogo: { width: 48, height: 48, borderRadius: 16, borderWidth: 2, borderColor: "rgba(255,255,255,0.8)" },
  heroMeta: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "600" },
  dots: { position: "absolute", bottom: 8, start: 0, end: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dotBar: { height: 6, borderRadius: 3, backgroundColor: "#fff" },
  sectionHead: { flexDirection: "row", alignItems: "flex-end", gap: 12, paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "700", textAlign: "left" },
  sectionSub: { fontSize: 12, marginTop: 2, textAlign: "left" },
  catRow: { gap: 16, paddingHorizontal: 16, paddingBottom: 4 },
  catItem: { width: 96, alignItems: "center", gap: 8 },
  catCircle: { width: 96, height: 96, borderRadius: 20, borderWidth: 3, overflow: "hidden", ...shadow.card },
  catLabel: { fontSize: 13, fontWeight: "800", alignSelf: "stretch", textAlign: "center", paddingHorizontal: 2 },
});
