import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useTheme } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { mainHomeSearch, subscribeHomePress } from "@/lib/home-navigation";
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
import { HomeDiscovery } from "@/components/HomeDiscovery";
import { FlashSale } from "@/components/FlashSale";
import { EmptyState, ErrorState, StoreCardSkeleton } from "@/components/States";
import { ACCENT, BRAND, BRAND_ON, shadow } from "@/lib/theme";
import type { Store, Zone } from "@/lib/types";
import { useTabBarSpace } from "@/lib/tab-bar-space";
import { isUnread, notificationsQuery } from "@/lib/notifications-api";
import { arabicDigits } from "@/lib/format";
import { Image } from "expo-image";
import { MAIN_SECTIONS } from "@/lib/sections";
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
  const storeList = useRef<FlatList<Store>>(null);
  const [openOnly, setOpenOnly] = useState(false);

  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const me = useQuery(meQuery());
  const notes = useQuery({ ...notificationsQuery(), enabled: me.isSuccess });
  const hasUnread = (notes.data ?? []).some(isUnread);
  const addresses = useQuery({ ...addressesQuery(), enabled: me.isSuccess });
  const { address } = useSelectedAddress(addresses.data);
  const detected = useDetectedLocation();
  const zone = address && typeof address.zoneId === "object" ? (address.zoneId as Zone) : null;
  const zoneId = zone?._id ?? (typeof address?.zoneId === "string" ? address.zoneId : undefined);

  const query = useQuery(storesQuery({ type: type === "all" ? undefined : type, category: category || undefined }));
  const stores = useMemo(() => {
    const origin = address && Number.isFinite(address.lat) ? address : detected ?? zone;
    const list = sortStoresByNearest(query.data ?? [], origin, zoneId);
    // Open stores first; the nearest-first order is kept within each group (stable sort).
    const ordered = [...list].sort((a, b) => Number(b.isOpen) - Number(a.isOpen));
    return openOnly ? ordered.filter((s) => s.isOpen) : ordered;
  }, [query.data, openOnly, address, detected, zone, zoneId]);

  // Top rated: only stores with real ratings, highest first; hidden when none are rated.
  const topRated = useMemo(() => stores.filter((s) => typeof s.rating === "number" && s.rating > 0).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 8), [stores]);
  const activeFilter = type !== "all" || !!category || openOnly;
  // Featured row is chosen from the content dashboard; nearby stores fill in until then.
  const managedFeatured = useAppContent("featured_store");
  const featuredDetails = useQueries({ queries: managedFeatured.map((f) => ({
    ...storeQuery(f.storeId ?? ""),
    enabled: focused && !!f.storeId && !stores.some((s) => s._id === f.storeId),
  })) });
  const pinned = managedFeatured.map((f, i) => stores.find((s) => s._id === f.storeId) ?? featuredDetails[i]?.data?.store).filter((x): x is Store => !!x);
  // Only dashboard-picked stores: repeating the nearby list right under it adds nothing.
  const featuredRow = pinned;
  const open = (s: Store) => router.push(`/store/${s._id}`);
  const clearFilters = useCallback(() => {
    const defaults = mainHomeSearch();
    setType(defaults.type);
    setCategory(defaults.category);
    setOpenOnly(defaults.open);
    storeList.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);
  useEffect(() => subscribeHomePress(clearFilters), [clearFilters]);

  // Collapsing header: the address bar slides away while scrolling down and returns on scroll up;
  // the search box stays pinned. Native-driver transform only, so scrolling never stutters.
  const scrollY = useRef(new Animated.Value(0)).current;
  const [barH, setBarH] = useState(0);
  const [topH, setTopH] = useState(0);
  const clampedY = useMemo(() => Animated.diffClamp(scrollY, 0, Math.max(1, barH)), [scrollY, barH]);
  const topShift = clampedY.interpolate({ inputRange: [0, Math.max(1, barH)], outputRange: [0, -Math.max(1, barH)], extrapolate: "clamp" });
  const barFade = clampedY.interpolate({ inputRange: [0, Math.max(1, barH)], outputRange: [1, 0], extrapolate: "clamp" });
  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }), [scrollY]);
  const refresh = () => {
    void query.refetch();
    void queryClient.invalidateQueries({ queryKey: ["app-content"] });
    if (me.isSuccess) void notes.refetch();
  };
  const outOfArea = !activeFilter;

  const header = (
    <View>
      {/* Filter chips */}
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {MAIN_SECTIONS.map((section) => (
            <Pressable key={section.id} accessibilityRole="button" accessibilityLabel={section.name}
              accessibilityState={{ selected: type === section.type }} onPress={() => setType(type === section.type ? "all" : section.type)}
              style={styles.sectionItem}>
              <View style={[styles.sectionPicture, { backgroundColor: c.surfaceVariant, borderColor: type === section.type ? ACCENT : c.outlineVariant }]}>
                <Image source={section.image} contentFit="contain" cachePolicy="memory-disk" style={styles.sectionImage} />
              </View>
              <Text numberOfLines={1} style={[styles.sectionLabel, { color: type === section.type ? BRAND : c.onSurface, borderBottomColor: type === section.type ? ACCENT : "transparent" }]}>{section.name}</Text>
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

      {!activeFilter && (
        <View style={styles.greeting}>
          <Text style={[styles.h1, { color: c.onSurface }]}>أهلاً {me.data?.name || "بيك"} 👋</Text>
          <Text style={[styles.sub, { color: c.onSurfaceVariant }]}>إيه اللي تحب تطلبه دلوقتي؟</Text>
        </View>
      )}
      {!activeFilter && <FlashSale storeIds={stores.map((s) => s._id)} />}

      <Section
        title={activeFilter ? `النتائج (${query.isLoading ? "..." : arabicDigits(stores.length)})` : "قريب منك"}
        subtitle={activeFilter ? "متاجر مطابقة لبحثك" : "متاجر يمكن أن تصلك بسرعة"}
      />
    </View>
  );

  const footer = query.isLoading || query.isError ? null : (
    <View>
      {!activeFilter && featuredRow.length > 0 && (
        <Section title="مميز عندنا">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingBottom: 8 }}>
            {featuredRow.map((s) => (
              <StoreCardCompact key={s._id} store={s} onPress={() => open(s)} />
            ))}
          </ScrollView>
        </Section>
      )}

      {!activeFilter && topRated.length > 0 && (
        <Section title="الأعلى تقييمًا">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingBottom: 8 }}>
            {topRated.map((s) => (
              <StoreCardCompact key={s._id} store={s} onPress={() => open(s)} />
            ))}
          </ScrollView>
        </Section>
      )}

      {!activeFilter && <PromoPosters onSection={(t) => { setType(t); storeList.current?.scrollToOffset({ offset: 0, animated: true }); }} />}
      <HomeDiscovery stores={query.data ?? []} category={category} onCategory={(id) => { setCategory(id); storeList.current?.scrollToOffset({ offset: 0, animated: true }); }} />
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={[]}>
      <Animated.View onLayout={(e) => setTopH(e.nativeEvent.layout.height)} style={[styles.top, { backgroundColor: c.background, transform: [{ translateY: topShift }] }]}>
      {/* App bar: same AHO blue brand header as every other screen */}
      <Animated.View onLayout={(e) => setBarH(e.nativeEvent.layout.height)} style={[styles.appBar, { paddingTop: insets.top + 8, opacity: barFade }]}>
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
          <Pressable onPress={() => router.push("/notifications")} hitSlop={10} accessibilityRole="button" accessibilityLabel={hasUnread ? "الإشعارات، فيه إشعارات جديدة" : "الإشعارات"} style={styles.bell}>
            <MaterialCommunityIcons name="bell-outline" size={22} color={BRAND_ON} />
            {hasUnread && <View style={styles.unreadDot} />}
          </Pressable>
        </View>
      </Animated.View>

      {/* Search: stays pinned at the top while the address bar slides away */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12, marginBottom: 12 }}>
      <Pressable
        onPress={() => router.push("/(tabs)/search")}
        accessibilityRole="search"
        style={[styles.search, { flex: 1, minWidth: 0, marginHorizontal: 0, marginBottom: 0, backgroundColor: c.surface, borderColor: c.outlineVariant }]}
      >
        <MaterialCommunityIcons name="magnify" size={18} color={c.onSurfaceVariant} />
        <Text style={{ color: c.onSurfaceVariant, fontSize: 14, flex: 1, textAlign: "left" }}>ابحث عن متجر أو قسم...</Text>
      </Pressable>
      </View>
      </Animated.View>

        <Animated.FlatList
          ref={storeList as never}
          onScroll={onScroll}
          scrollEventThrottle={16}
          key={storeColumns}
          numColumns={storeColumns}
          columnWrapperStyle={storeColumns > 1 ? { gap: 12, paddingHorizontal: 16 } : undefined}
          removeClippedSubviews
          initialNumToRender={4}
          maxToRenderPerBatch={6}
          windowSize={7}
          data={query.isLoading || query.isError ? [] : stores}
          keyExtractor={(s) => s._id}
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          contentContainerStyle={[{ paddingTop: topH, paddingBottom: tabSpace }, storeColumns > 1 && { alignSelf: "center", width: "100%", maxWidth: 1200 }]}
          refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={refresh} colors={[BRAND]} tintColor={BRAND} progressViewOffset={topH} />}
          renderItem={({ item }: { item: Store }) => (
            <View style={storeColumns > 1 ? { flex: 1 } : { paddingHorizontal: 16 }}>
              <StoreCard store={item} onPress={() => open(item)} />
            </View>
          )}
          ListEmptyComponent={
            query.isError ? (
              <ErrorState error={query.error} onRetry={() => query.refetch()} />
            ) : query.isLoading ? (
              <View style={{ paddingHorizontal: 16, gap: 4 }}>
                <StoreCardSkeleton />
                <StoreCardSkeleton />
                <StoreCardSkeleton />
              </View>
            ) : (
              <EmptyState
                title={outOfArea ? "لسه مش بنوصّل لمنطقتك" : "لا توجد نتائج مطابقة"}
                body={outOfArea ? "تقدر تختار عنوان تاني أو تستلم طلبك من الفرع." : "جرّب كلمة بحث أخرى أو غيّر التصنيف."}
                actionLabel={outOfArea ? "غيّر العنوان" : "مسح الفلاتر"}
                onAction={outOfArea ? () => router.push("/addresses") : clearFilters}
              />
            )
          }
        />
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
    <View style={{ marginTop: 20 }}>
      <View style={styles.sectionHead}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.sectionTitle, { color: c.onSurface }]}>{title}</Text>
          {subtitle && <Text style={[styles.sectionSub, { color: c.onSurfaceVariant }]}>{subtitle}</Text>}
        </View>
        {onAll && (
          <Pressable onPress={onAll} style={styles.row}>
            <Text style={{ color: BRAND, fontSize: 12, fontWeight: "700" }}>الكل</Text>
            <MaterialCommunityIcons name="chevron-left" size={16} color={BRAND} />
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

type Slide = { kind: "store"; id: string; store: Store };

function HeroCarousel({ stores, onOpenStore, active }: { stores: Store[]; onOpenStore: (s: Store) => void; active: boolean }) {
  const { width } = useWindowDimensions();
  const slides = useMemo<Slide[]>(() => stores.slice(0, 5).map((store) => ({
    kind: "store",
    id: `s-${store._id}`,
    store,
  })), [stores]);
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
              <Pressable style={StyleSheet.absoluteFill} onPress={() => onOpenStore(s.store)} accessibilityRole="button" accessibilityLabel={s.store.name}>
                <AppImage {...storePhoto(s.store)} fallback={STORE_FALLBACK} style={StyleSheet.absoluteFill} priority="high" decorative />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.4)" }]} />
                <View style={styles.heroStore}>
                  <AppImage {...storePhoto(s.store, true)} fallback={STORE_FALLBACK} style={styles.heroLogo} decorative />
                  <View style={{ flex: 1, minWidth: 0, alignItems: "flex-start" }}>
                    <Text style={styles.heroSub}>متجر مميز</Text>
                    <Text numberOfLines={1} style={[styles.heroTitle, { fontSize: 18 }]}>{s.store.name}</Text>
                    <View style={styles.row}>
                      {typeof s.store.rating === "number" && <MaterialCommunityIcons name="star" size={12} color={ACCENT} />}
                      <Text style={styles.heroMeta}>{typeof s.store.rating === "number" ? `${s.store.rating.toFixed(1)} • توصيل سريع` : "توصيل سريع"}</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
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
  top: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 },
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
  sectionItem: { width: 92, alignItems: "center", gap: 6 },
  sectionPicture: { width: 92, height: 92, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  sectionImage: { width: 72, height: 72 },
  bell: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  unreadDot: { position: "absolute", top: 6, end: 7, width: 9, height: 9, borderRadius: 5, backgroundColor: "#E53935", borderWidth: 1.5, borderColor: BRAND },
  sectionLabel: { width: "100%", fontSize: 12, fontWeight: "700", lineHeight: 28, textAlign: "center", borderBottomWidth: 2, paddingBottom: 4 },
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
