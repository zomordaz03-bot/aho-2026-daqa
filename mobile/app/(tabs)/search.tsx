import { useTabBarSpace } from "@/lib/tab-bar-space";
import { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Chip, List, Searchbar, Text } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ACCENT, BRAND, BRAND_ON } from "@/lib/theme";
import { useRouter } from "expo-router";
import { usePrefs } from "@/lib/prefs";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { APP_CATEGORIES, productSearchQuery, storesInfiniteQuery } from "@/lib/queries";
import { formatEGP } from "@/lib/format";
import { StoreCard } from "@/components/StoreCard";
import { StoreCardSkeleton } from "@/components/States";
import { DataList } from "@/components/DataList";
import { BackButton } from "@/components/BackButton";

export default function Search() {
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const router = useRouter();
  const { t } = usePrefs();
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [debounced, setDebounced] = useState("");

  // Debounce must run as an effect — a useMemo cleanup is never invoked.
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const query = useInfiniteQuery(storesInfiniteQuery({ q: debounced, type }));
  const products = useQuery(productSearchQuery(debounced));
  const stores = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);

  const types = [
    { id: "all", label: t("الكل", "All") },
    { id: "restaurant", label: t("مطاعم", "Restaurants") },
    { id: "grocery", label: t("سوبر ماركت", "Groceries") },
    { id: "pharmacy", label: t("صيدليات", "Pharmacies") },
    { id: "coffee", label: t("قهوة", "Coffee") },
    { id: "bakery", label: t("حلويات", "Sweets") },
  ];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={[]}>
      <View style={[styles.header, { backgroundColor: BRAND, paddingTop: insets.top + 4, borderBottomWidth: 3, borderBottomColor: ACCENT }]}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
        <BackButton color={BRAND_ON} />
        <Searchbar
          autoFocus={false}
          placeholder={t("اكتب اسم المتجر أو المنتج", "Search stores or products")}
          value={q}
          onChangeText={setQ}
          style={{ borderRadius: 16, flex: 1, minWidth: 0 }}
        />
        </View>
        <FlatList
          removeClippedSubviews
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={60}
          windowSize={7}
          horizontal
          showsHorizontalScrollIndicator={false}
          data={types}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
          renderItem={({ item }) => (
            <Chip selected={type === item.id} onPress={() => setType(item.id)}>
              {item.label}
            </Chip>
          )}
        />
      </View>

      <DataList
        data={stores}
        keyExtractor={(s) => s._id}
        contentContainerStyle={[styles.list, { paddingBottom: tabSpace }]}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <StoreCard store={item} onPress={() => router.push(`/store/${item._id}`)} />
        )}
        isLoading={query.isLoading}
        isRefetching={query.isRefetching && !query.isFetchingNextPage}
        error={query.error}
        onRefresh={() => query.refetch()}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
        }}
        isFetchingNextPage={query.isFetchingNextPage}
        skeleton={
          <>
            <StoreCardSkeleton />
            <StoreCardSkeleton />
          </>
        }
        emptyTitle={t("مفيش نتائج", "No results")}
        emptyBody={t("جرّب كلمة تانية أو غيّر القسم.", "Try another keyword or category.")}
        header={
          !debounced ? (
            <View style={{ gap: 8, marginBottom: 12 }}>
              <Text variant="titleMedium" style={{ fontWeight: "800" }}>
                {t("أقسام مشهورة", "Popular categories")}
              </Text>
              <View style={styles.chips}>
                {APP_CATEGORIES.map((c) => (
                  <Chip key={c.id} onPress={() => setQ(c.name)}>
                    {c.emoji} {c.name}
                  </Chip>
                ))}
              </View>
            </View>
          ) : products.data && products.data.length > 0 ? (
            <View style={{ gap: 8, marginBottom: 12 }}>
              <Text variant="titleMedium" style={{ fontWeight: "800" }}>
                {t("منتجات مطابقة", "Matching products")}
              </Text>
              {products.data.slice(0, 6).map((p) => (
                <List.Item
                  key={p._id}
                  title={p.name}
                  description={`${formatEGP(p.price)}${p.storeName ? ` · ${p.storeName}` : ""}`}
                  left={(props) => <List.Icon {...props} icon="food-outline" />}
                  onPress={() =>
                    router.push({
                      pathname: "/product/[id]",
                      params: { id: p._id, storeId: p.storeId ?? "" },
                    })
                  }
                />
              ))}
              <Text variant="titleMedium" style={{ fontWeight: "800", marginTop: 4 }}>
                {t("متاجر", "Stores")}
              </Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 4 },
  list: { padding: 16, paddingBottom: 32 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
