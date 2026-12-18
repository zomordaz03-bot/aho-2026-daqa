import { GuestGate } from "@/components/GuestGate";
import { useAuthed } from "@/lib/api";
import { useMemo, useState } from "react";
import { BrandAppbar } from "@/components/BrandAppbar";
import { FlatList, StyleSheet, View, useWindowDimensions } from "react-native";
import { Appbar, Button, SegmentedButtons, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { storesQuery } from "@/lib/queries";
import { favorites, useFavorites } from "@/lib/favorites";
import { StoreCard } from "@/components/StoreCard";
import { EmptyState, ErrorState, StoreCardSkeleton } from "@/components/States";
import { usePrefs } from "@/lib/prefs";
import { dirIcon } from "@/lib/direction";

function FavoritesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = usePrefs();
  const favs = useFavorites();
  const { width } = useWindowDimensions();
  const columns = width >= 900 ? 3 : width >= 600 ? 2 : 1;
  const [tab, setTab] = useState<"stores" | "products">("stores");

  const query = useQuery(storesQuery());
  const favStores = useMemo(
    () => (query.data ?? []).filter((s) => favs.stores.includes(s._id)),
    [query.data, favs.stores],
  );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
      <BrandAppbar>
        <Appbar.Action icon={dirIcon("arrow-right")} accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}
        />
        <Appbar.Content title={t("المفضلة", "Favorites")} />
        {favs.stores.length + favs.products.length > 0 && (
          <Appbar.Action
            icon="broom"
            onPress={() => {
              favs.stores.forEach((id) => favorites.toggleStore(id));
              favs.products.forEach((id) => favorites.toggleProduct(id));
            }}
          />
        )}
      </BrandAppbar>

      <View style={{ padding: 16, paddingBottom: 4 }}>
        <SegmentedButtons
          value={tab}
          onValueChange={(v) => setTab(v as typeof tab)}
          buttons={[
            { value: "stores", label: `${t("المتاجر", "Stores")} (${favs.stores.length})` },
            { value: "products", label: `${t("الأصناف", "Items")} (${favs.products.length})` },
          ]}
        />
      </View>

      {tab === "stores" ? (
        query.isError ? (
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
            data={favStores}
            keyExtractor={(s) => s._id}
            contentContainerStyle={[styles.list, columns > 1 && { alignSelf: "center", width: "100%", maxWidth: 1100 }]}
            renderItem={({ item, index }) => (
              <View style={columns > 1 ? { flex: 1 } : undefined}>
                <StoreCard store={item} onPress={() => router.push(`/store/${item._id}`)} />
              </View>
            )}
            ListEmptyComponent={
              query.isLoading ? (
                <View>
                  <StoreCardSkeleton />
                  <StoreCardSkeleton />
                </View>
              ) : (
                <EmptyState
                  title={t("مفيش متاجر مفضلة", "No saved stores yet")}
                  body={t(
                    "اضغط على القلب في أي متجر عشان يظهر هنا.",
                    "Tap the heart on any store to save it here.",
                  )}
                  actionLabel={t("تصفّح المتاجر", "Browse stores")}
                  onAction={() => router.push("/(tabs)/home")}
                />
              )
            }
          />
        )
      ) : favs.products.length ? (
        <View style={styles.list}>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {t(
              "الأصناف المحفوظة بتفتح من صفحة المتجر بتاعها.",
              "Saved items open from their store page.",
            )}
          </Text>
          <Button mode="contained-tonal" onPress={() => router.push("/(tabs)/search")}>
            {t("دوّر على صنف", "Find an item")}
          </Button>
        </View>
      ) : (
        <EmptyState
          title={t("مفيش أصناف محفوظة", "No saved items")}
          body={t(
            "احفظ أصنافك المفضلة من صفحة الصنف.",
            "Save your favourite items from the product page.",
          )}
          actionLabel={t("ابدأ التصفّح", "Start browsing")}
          onAction={() => router.push("/(tabs)/home")}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 40, gap: 12 },
});


/** Visitors (guest mode) see a sign-in prompt instead of an account-only screen. */
export default function Favorites() {
  const authed = useAuthed();
  if (!authed) return <GuestGate icon="heart-outline" title="سجّل دخولك عشان تحفظ المفضلة" body="المتاجر والأصناف اللي بتحبها هتلاقيها هنا." redirect="/favorites" />;
  return <FavoritesScreen />;
}
