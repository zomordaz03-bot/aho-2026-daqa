import { useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import {
  Appbar,
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  Modal,
  Portal,
  Text,
  useTheme,
} from "react-native-paper";
import { AppImage } from "@/components/AppImage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { storeQuery, storeRatingQuery, storeReviewsQuery } from "@/lib/queries";
import { formatEGP } from "@/lib/format";
import { ErrorState, LoadingState } from "@/components/States";
import { cart, cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { favorites, useFavorites } from "@/lib/favorites";
import type { Product, ProductOption } from "@/lib/types";
import { ACCENT } from "@/lib/theme";

export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const cartState = useCart();
  const favs = useFavorites();
  const query = useQuery(storeQuery(String(id)));
  const rating = useQuery(storeRatingQuery(String(id)));
  const reviews = useQuery(storeReviewsQuery(String(id)));
  const [category, setCategory] = useState<string>("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);

  const store = query.data?.store;
  const products = useMemo(() => query.data?.products ?? [], [query.data]);
  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products],
  );
  const visible = category ? products.filter((p) => p.category === category) : products;

  const extra = useMemo(() => {
    if (!selected?.options) return 0;
    return selected.options.reduce((sum, opt: ProductOption) => {
      const label = choices[opt.title];
      const choice = opt.choices.find((c) => c.label === label);
      return sum + (choice?.extraPrice ?? 0);
    }, 0);
  }, [selected, choices]);

  const openProduct = (p: Product) => {
    setSelected(p);
    setQty(1);
    setChoices({});
  };

  const confirmAdd = () => {
    if (!selected || !store) return;
    cart.add(store, selected, qty, Object.values(choices), extra);
    setSelected(null);
    router.push("/cart");
  };

  if (query.isLoading) return <LoadingState label="بنجهّز المنيو..." />;
  if (query.isError || !store)
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const fav = favs.stores.includes(store._id);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title={store.name} />
        <Appbar.Action
          icon={fav ? "heart" : "heart-outline"}
          iconColor={fav ? theme.colors.error : undefined}
          onPress={() => favorites.toggleStore(store._id)}
        />
      </Appbar.Header>

      <FlatList
        removeClippedSubviews
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={60}
        windowSize={7}
        data={visible}
        keyExtractor={(p) => p._id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <AppImage
              uri={store.cover || store.logo}
              style={styles.cover}
              priority="high"
              recyclingKey={store._id}
              decorative
            />
            <View style={{ gap: 4 }}>
              <Text variant="titleLarge" style={{ fontWeight: "900" }}>
                {store.name}
              </Text>
              {!!store.description && (
                <Text style={{ color: theme.colors.onSurfaceVariant }}>{store.description}</Text>
              )}
              <View style={styles.metaRow}>
                <Chip compact icon="star">
                  {(rating.data?.average ?? store.rating ?? 4.6).toFixed(1)}
                  {rating.data?.count ? ` (${rating.data.count})` : ""}
                </Chip>
                <Chip compact icon="clock-outline">
                  {store.etaMinutes ?? 35} دقيقة
                </Chip>
                <Chip compact icon="motorbike">
                  {formatEGP(store.deliveryFee)}
                </Chip>
                <Chip compact style={{ backgroundColor: store.isOpen ? "#DCFCE7" : "#FEE2E2" }}>
                  {store.isOpen ? "مفتوح" : "مغلق"}
                </Chip>
              </View>
            </View>

            {reviews.data && reviews.data.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text variant="titleSmall" style={{ fontWeight: "800" }}>
                  آراء العملاء
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10, paddingVertical: 2 }}
                >
                  {reviews.data.slice(0, 8).map((r) => (
                    <View
                      key={r._id}
                      style={[styles.reviewCard, { borderColor: theme.colors.outlineVariant }]}
                    >
                      <Text variant="labelLarge" style={{ fontWeight: "800" }}>
                        {"★".repeat(Math.max(1, Math.min(5, Math.round(r.rating))))}
                      </Text>
                      <Text variant="bodySmall" numberOfLines={3}>
                        {r.comment || "تجربة كويسة"}
                      </Text>
                      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {r.userName || "عميل AHO"}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {categories.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
              >
                <Chip selected={!category} onPress={() => setCategory("")}>
                  الكل
                </Chip>
                {categories.map((c) => (
                  <Chip key={c} selected={category === c} onPress={() => setCategory(c)}>
                    {c}
                  </Chip>
                ))}
              </ScrollView>
            )}
            <Divider />
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.item} onPress={() => openProduct(item)} mode="outlined">
            <Card.Content style={styles.itemRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="titleSmall" style={{ fontWeight: "800" }}>
                  {item.name}
                </Text>
                {!!item.description && (
                  <Text
                    numberOfLines={2}
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {item.description}
                  </Text>
                )}
                <Text style={{ fontWeight: "800", color: theme.colors.primary }}>
                  {formatEGP(item.price)}
                </Text>
              </View>
              <AppImage uri={item.image} style={styles.thumb} recyclingKey={item._id} decorative />
            </Card.Content>
          </Card>
        )}
      />

      {cartCount(cartState) > 0 && (
        <View style={[styles.bar, { backgroundColor: theme.colors.primary }]}>
          <Badge style={{ backgroundColor: ACCENT, color: "#1F1300" }}>
            {cartCount(cartState)}
          </Badge>
          <Text style={{ color: "#fff", fontWeight: "800", flex: 1 }}>
            {formatEGP(cartSubtotal(cartState))}
          </Text>
          <Button
            mode="contained"
            buttonColor={ACCENT}
            textColor="#1F1300"
            onPress={() => router.push("/cart")}
          >
            عرض السلة
          </Button>
        </View>
      )}

      <Portal>
        <Modal
          visible={Boolean(selected)}
          onDismiss={() => setSelected(null)}
          contentContainerStyle={[styles.sheet, { backgroundColor: theme.colors.surface }]}
        >
          {selected && (
            <ScrollView contentContainerStyle={{ gap: 12 }}>
              <AppImage uri={selected.image} style={styles.sheetImg} priority="high" decorative />
              <Text variant="titleLarge" style={{ fontWeight: "800" }}>
                {selected.name}
              </Text>
              {!!selected.description && (
                <Text style={{ color: theme.colors.onSurfaceVariant }}>{selected.description}</Text>
              )}

              {selected.options?.map((opt) => (
                <View key={opt.title} style={{ gap: 6 }}>
                  <Text style={{ fontWeight: "700" }}>
                    {opt.title} {opt.required ? "(مطلوب)" : ""}
                  </Text>
                  <View style={styles.chips}>
                    {opt.choices.map((c) => (
                      <Chip
                        key={c.label}
                        selected={choices[opt.title] === c.label}
                        onPress={() => setChoices((s) => ({ ...s, [opt.title]: c.label }))}
                      >
                        {c.label}
                        {c.extraPrice ? ` +${formatEGP(c.extraPrice)}` : ""}
                      </Chip>
                    ))}
                  </View>
                </View>
              ))}

              <View style={styles.qtyRow}>
                <Button mode="outlined" onPress={() => setQty((q) => Math.max(1, q - 1))}>
                  −
                </Button>
                <Text variant="titleMedium">{qty}</Text>
                <Button mode="outlined" onPress={() => setQty((q) => q + 1)}>
                  +
                </Button>
              </View>

              <Button
                mode="contained"
                buttonColor={ACCENT}
                textColor="#1F1300"
                disabled={!store.isOpen}
                onPress={confirmAdd}
              >
                إضافة للسلة · {formatEGP((selected.price + extra) * qty)}
              </Button>
            </ScrollView>
          )}
        </Modal>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 120, gap: 10 },
  cover: { width: "100%", height: 170, borderRadius: 18, backgroundColor: "#E2E8F0" },
  reviewCard: { width: 180, gap: 4, padding: 12, borderWidth: 1, borderRadius: 14 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  item: { borderRadius: 16 },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  thumb: { width: 84, height: 84, borderRadius: 14, backgroundColor: "#E2E8F0" },
  bar: {
    position: "absolute",
    insetInline: 16,
    bottom: 20,
    borderRadius: 18,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sheet: { margin: 16, borderRadius: 20, padding: 16, maxHeight: "85%" },
  sheetImg: { width: "100%", height: 180, borderRadius: 16, backgroundColor: "#E2E8F0" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  qtyRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20 },
});
