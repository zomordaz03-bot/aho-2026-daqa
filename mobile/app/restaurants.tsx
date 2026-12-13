import { useMemo, useState } from "react";
import { BrandAppbar } from "@/components/BrandAppbar";
import { FlatList, RefreshControl, StyleSheet, View, useWindowDimensions } from "react-native";
import { ActivityIndicator, Appbar, Chip, Searchbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { storesInfiniteQuery } from "@/lib/queries";
import { StoreCard } from "@/components/StoreCard";
import { EmptyState, ErrorState, StoreCardSkeleton } from "@/components/States";
import { usePrefs } from "@/lib/prefs";
import { dirIcon } from "@/lib/direction";

type SortKey = "recommended" | "rating" | "fee" | "eta";

export default function Restaurants() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = usePrefs();
  const { width } = useWindowDimensions();
  const columns = width >= 900 ? 3 : width >= 600 ? 2 : 1;
  const params = useLocalSearchParams<{ category?: string; type?: string; title?: string }>();

  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [openOnly, setOpenOnly] = useState(false);

  const query = useInfiniteQuery(
    storesInfiniteQuery({
      category: params.category,
      type: params.type ?? "restaurant",
    }),
  );

  const stores = useMemo(() => {
    let list = query.data?.pages.flatMap((p) => p.items) ?? [];
    const term = q.trim().toLowerCase();
    if (term) list = list.filter((s) => s.name?.toLowerCase().includes(term));
    if (openOnly) list = list.filter((s) => s.isOpen);
    const sorted = [...list];
    if (sort === "rating") sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (sort === "fee") sorted.sort((a, b) => (a.deliveryFee ?? 0) - (b.deliveryFee ?? 0));
    if (sort === "eta") sorted.sort((a, b) => (a.etaMinutes ?? 99) - (b.etaMinutes ?? 99));
    return sorted;
  }, [query.data, q, sort, openOnly]);

  const sorts: { key: SortKey; label: string }[] = [
    { key: "recommended", label: t("مقترح", "Recommended") },
    { key: "rating", label: t("الأعلى تقييماً", "Top rated") },
    { key: "fee", label: t("أقل توصيل", "Lowest fee") },
    { key: "eta", label: t("الأسرع", "Fastest") },
  ];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
      <BrandAppbar>
        <Appbar.Action icon={dirIcon("arrow-right")} accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
        />
        <Appbar.Content title={params.title || t("المطاعم", "Restaurants")} />
      </BrandAppbar>

      <View style={styles.filters}>
        <Searchbar
          value={q}
          onChangeText={setQ}
          placeholder={t("دوّر على مطعم", "Search restaurants")}
          style={{ borderRadius: 16 }}
          inputStyle={{ minHeight: 0 }}
        />
        <FlatList
          removeClippedSubviews
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={60}
          windowSize={7}
          horizontal
          showsHorizontalScrollIndicator={false}
          data={sorts}
          keyExtractor={(s) => s.key}
          contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
          renderItem={({ item }) => (
            <Chip
              selected={sort === item.key}
              showSelectedCheck={false}
              onPress={() => setSort(item.key)}
              style={
                sort === item.key ? { backgroundColor: theme.colors.primaryContainer } : undefined
              }
            >
              {item.label}
            </Chip>
          )}
          ListFooterComponent={
            <Chip
              icon="door-open"
              selected={openOnly}
              showSelectedCheck={false}
              onPress={() => setOpenOnly((v) => !v)}
              style={openOnly ? { backgroundColor: theme.colors.primaryContainer } : undefined}
            >
              {t("مفتوح دلوقتي", "Open now")}
            </Chip>
          }
        />
      </View>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          key={columns}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? { gap: 12 } : undefined}
          removeClippedSubviews
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={60}
          windowSize={7}
          data={stores}
          keyExtractor={(s) => s._id}
          contentContainerStyle={[styles.list, columns > 1 && { alignSelf: "center", width: "100%", maxWidth: 1100 }]}
          refreshControl={
            <RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
          }}
          renderItem={({ item }) => (
            <View style={columns > 1 ? { flex: 1 } : undefined}>
              <StoreCard store={item} onPress={() => router.push(`/store/${item._id}`)} />
            </View>
          )}
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <ActivityIndicator animating style={{ marginVertical: 16 }} />
            ) : stores.length ? (
              <Text
                variant="bodySmall"
                style={{ textAlign: "center", color: theme.colors.onSurfaceVariant, padding: 12 }}
              >
                {t("خلصت القائمة", "That's all for now")}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            query.isLoading ? (
              <View>
                <StoreCardSkeleton />
                <StoreCardSkeleton />
              </View>
            ) : (
              <EmptyState
                title={t("مفيش نتائج", "No results")}
                body={t("جرّب تغيّر الفلاتر أو البحث.", "Try changing the filters or search.")}
                actionLabel={t("مسح الفلاتر", "Clear filters")}
                onAction={() => {
                  setQ("");
                  setOpenOnly(false);
                  setSort("recommended");
                }}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  filters: { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  list: { padding: 16, paddingBottom: 40 },
});
