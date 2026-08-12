import { useMemo, useState } from "react";
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Badge, Button, Card, IconButton, Searchbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { APP_CATEGORIES, storesQuery } from "@/lib/queries";
import { StoreCard } from "@/components/StoreCard";
import { EmptyState, ErrorState, StoreCardSkeleton } from "@/components/States";
import { cartCount, useCart } from "@/lib/cart";
import { usePrefs } from "@/lib/prefs";

export default function Home() {
  const theme = useTheme();
  const router = useRouter();
  const cart = useCart();
  const { t } = usePrefs();
  const [category, setCategory] = useState<string>("");

  const query = useQuery(storesQuery({ category }));
  const stores = query.data ?? [];

  const header = useMemo(
    () => (
      <View style={styles.headerBlock}>
        <Searchbar
          placeholder={t("دوّر على مطعم أو منتج", "Search for a store or product")}
          value=""
          onFocus={() => router.push("/(tabs)/search")}
          onChangeText={() => {}}
          style={styles.search}
          inputStyle={{ minHeight: 44 }}
        />

        <View style={styles.sectionRow}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            {t("الأقسام", "Categories")}
          </Text>
          <Button compact onPress={() => router.push("/categories")}>
            {t("عرض الكل", "See all")}
          </Button>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {[{ id: "", name: t("الكل", "All"), emoji: "✨" }, ...APP_CATEGORIES].map((c) => {
            const active = category === c.id;
            return (
              <Card
                key={c.id || "all"}
                mode={active ? "contained" : "outlined"}
                style={[
                  styles.catCard,
                  active && { backgroundColor: theme.colors.primaryContainer },
                ]}
                onPress={() => setCategory(c.id)}
              >
                <Card.Content style={styles.catContent}>
                  <Text style={{ fontSize: 22 }}>{c.emoji}</Text>
                  <Text variant="labelSmall" numberOfLines={1}>
                    {c.name}
                  </Text>
                </Card.Content>
              </Card>
            );
          })}
        </ScrollView>

        <Text variant="titleMedium" style={styles.sectionTitle}>
          {category ? t("متاجر القسم", "Category stores") : t("المتاجر القريبة منك", "Stores near you")}
        </Text>
      </View>
    ),
    [category, router, t, theme.colors.primaryContainer],
  );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <View style={styles.topBar}>
        <View>
          <Text variant="titleLarge" style={{ fontWeight: "900", color: theme.colors.primary }}>
            AHO
          </Text>
          <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
            All Home Order · {t("الدقهلية", "Dakahlia")}
          </Text>
        </View>
        <View style={{ flexDirection: "row" }}>
          <IconButton icon="bell-outline" onPress={() => router.push("/notifications")} />
          <View>
            <IconButton icon="cart-outline" onPress={() => router.push("/cart")} />
            {cartCount(cart) > 0 && <Badge style={styles.badge}>{cartCount(cart)}</Badge>}
          </View>
        </View>
      </View>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          removeClippedSubviews
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={60}
          windowSize={7}
          data={stores}
          keyExtractor={(s) => s._id}
          ListHeaderComponent={header}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} />
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 40)}>
              <StoreCard store={item} onPress={() => router.push(`/store/${item._id}`)} />
            </Animated.View>
          )}
          ListEmptyComponent={
            query.isLoading ? (
              <View style={{ gap: 4 }}>
                <StoreCardSkeleton />
                <StoreCardSkeleton />
                <StoreCardSkeleton />
              </View>
            ) : (
              <EmptyState
                title={t("مفيش متاجر في القسم ده حالياً", "No stores in this category yet")}
                body={t("جرّب قسم تاني أو ارجع لاحقاً.", "Try another category or check back later.")}
                actionLabel={t("عرض كل المتاجر", "Show all stores")}
                onAction={() => setCategory("")}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  badge: { position: "absolute", top: 4, insetInlineEnd: 2 },
  headerBlock: { gap: 10, marginBottom: 8 },
  search: { borderRadius: 16 },
  sectionTitle: { fontWeight: "800", marginTop: 6 },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  catRow: { gap: 8, paddingVertical: 2 },
  catCard: { width: 84, borderRadius: 16 },
  catContent: { alignItems: "center", gap: 4, paddingVertical: 10, paddingHorizontal: 4 },
  list: { padding: 16, paddingBottom: 32 },
});
