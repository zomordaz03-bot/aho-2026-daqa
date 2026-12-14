import { SafeModal } from "@/components/SafeModal";
import { useState } from "react";
import { FlatList, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Button, IconButton, Text, TextInput, TouchableRipple, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { productPhoto } from "@/lib/pharmacy-images";
import { AppImage } from "@/components/AppImage";
import { favorites, useFavorites } from "@/lib/favorites";
import { formatEGP } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import type { Product, Store } from "@/lib/types";
import { shadow } from "@/lib/theme";
import { BackButton } from "@/components/BackButton";

type Props = {
  store: Store; products: Product[]; visible: Product[]; categories: string[];
  search: string; category: string; sort: string; available: boolean;
  onSearch: (value: string) => void; onCategory: (value: string) => void;
  onSort: (value: "default" | "price-asc" | "price-desc" | "name") => void;
  onAvailable: () => void; onReset: () => void;
  onOpen: (product: Product) => void; onAdd: (product: Product) => void;
};

export function MarketCatalogue(props: Props) {
  const { store, products, visible, categories, search, category, sort, available } = props;
  const c = useTheme().colors;
  const router = useRouter();
  const { t } = usePrefs();
  const { width } = useWindowDimensions();
  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const favs = useFavorites();
  const [panel, setPanel] = useState<"sort" | "filter" | null>(null);
  const sorts = [
    { key: "default" as const, label: t("الافتراضي", "Default") },
    { key: "price-asc" as const, label: t("الأقل سعراً", "Lowest price") },
    { key: "price-desc" as const, label: t("الأعلى سعراً", "Highest price") },
    { key: "name" as const, label: t("الاسم (أ-ي)", "Name") },
  ];
  const header = <>
    <View style={styles.identity}>
      <AppImage uri={store.logo} style={styles.logo} decorative />
      <View style={styles.title}><Text variant="titleLarge" numberOfLines={2}>{store.name}</Text>
        <Text variant="bodySmall" style={{ color: c.onSurfaceVariant }}>{store.isOpen ? t("مفتوح الآن", "Open now") : t("مغلق", "Closed")} · {t("التوصيل", "Delivery")} {formatEGP(store.deliveryFee)}</Text>
      </View>
      <IconButton icon="bell-outline" accessibilityLabel={t("الإشعارات", "Notifications")} onPress={() => router.push("/notifications")} />
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
      {["", ...categories].map((cat) => {
        const image = products.find((p) => (!cat || p.category === cat) && p.image)?.image;
        const active = category === cat;
        return <View key={cat || "all"} style={styles.category}>
          <View style={[styles.diamond, { backgroundColor: active ? c.primaryContainer : c.surfaceVariant }]} />
          {image ? <AppImage uri={image} contentFit="contain" style={styles.categoryImage} decorative /> : <MaterialCommunityIcons name="basket-outline" size={40} color={c.primary} />}
          <Button mode="text" onPress={() => props.onCategory(cat)} accessibilityState={{ selected: active }} labelStyle={[styles.categoryLabel, { color: active ? c.primary : c.onSurface }]} contentStyle={styles.categoryButton}>{cat || t("الكل", "All")}</Button>
        </View>;
      })}
    </ScrollView>
    <View style={styles.filters}>
      <Button mode="outlined" icon="filter-variant" onPress={() => setPanel("filter")} accessibilityState={{ selected: available }}>{t("تصفية", "Filter")}{available ? " •" : ""}</Button>
      <Button mode="outlined" icon="sort" onPress={() => setPanel("sort")} accessibilityLabel={t("ترتيب المنتجات", "Sort products")}>{t("ترتيب", "Sort")}{sort !== "default" ? " •" : ""}</Button>
      <Text variant="bodySmall" style={{ color: c.onSurfaceVariant, flexShrink: 1 }}>{visible.length} {t("منتج", "products")}</Text>
    </View>
    {(search || category || available || sort !== "default") && <Button mode="text" onPress={props.onReset}>{t("مسح الفلاتر", "Clear filters")}</Button>}
  </>;
  return <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: c.surface }]}>
    <View style={styles.searchRow}>
      <BackButton />
      <TextInput mode="outlined" value={search} onChangeText={props.onSearch} placeholder={t("نفسك في إيه؟", "What are you looking for?")} accessibilityLabel={t("ابحث داخل الماركت", "Search market")} right={<TextInput.Icon icon="magnify" />} style={[styles.search, { backgroundColor: c.surface }]} />
    </View>
    <FlatList key={columns} numColumns={columns} data={visible} keyExtractor={(p) => p._id} ListHeaderComponent={header}
      columnWrapperStyle={styles.row} contentContainerStyle={styles.list} initialNumToRender={8}
      ListEmptyComponent={<Text style={styles.empty}>{t("لا توجد منتجات مطابقة لبحثك.", "No matching products.")}</Text>}
      renderItem={({ item: p }) => {
        const fav = favs.products.includes(p._id);
        return <View style={[styles.product, shadow.card, { maxWidth: `${100 / columns}%`, backgroundColor: c.surface, borderColor: c.outlineVariant }]}>
          <TouchableRipple onPress={() => props.onOpen(p)} accessibilityRole="button" accessibilityLabel={p.name}>
          <View style={[styles.imageBox, { backgroundColor: c.surface }]}>
            {productPhoto(p, store).uri || productPhoto(p, store).bundledFallback ? <AppImage {...productPhoto(p, store)} contentFit="contain" style={styles.productImage} recyclingKey={p._id} accessibilityLabel={p.name} /> : <MaterialCommunityIcons name="image-outline" size={44} color={c.onSurfaceVariant} />}
          </View>
          </TouchableRipple>
          <IconButton icon={fav ? "heart" : "heart-outline"} iconColor={fav ? c.error : c.onSurfaceVariant} containerColor={c.surface} style={styles.heart} accessibilityLabel={fav ? t("إزالة من المفضلة", "Remove favorite") : t("إضافة للمفضلة", "Add favorite")} accessibilityState={{ selected: fav }} onPress={() => favorites.toggleProduct(p._id)} />
          <View style={styles.details}>
            <Text variant="labelSmall" numberOfLines={1} style={{ color: c.onSurfaceVariant }}>{p.category}</Text>
            <Text variant="titleSmall" numberOfLines={3} style={styles.name} onPress={() => props.onOpen(p)}>{p.name}</Text>
            <Text variant="bodySmall" numberOfLines={2} style={[styles.description, { color: c.onSurfaceVariant }]}>{p.description || " "}</Text>
            <Text variant="titleLarge" style={{ color: c.onSurface }}>{formatEGP(p.price)}</Text>
            <Button mode="contained" icon="plus" disabled={p.isAvailable === false || !store.isOpen} onPress={() => props.onAdd(p)} contentStyle={styles.add} labelStyle={styles.addLabel} style={styles.addButton}>{p.isAvailable === false ? t("غير متاح", "Unavailable") : !store.isOpen ? t("المتجر مغلق", "Store closed") : t("أضف للسلة", "Add to basket")}</Button>
          </View>
        </View>;
      }} />
    <SafeModal visible={panel !== null} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
      <View style={[styles.modal, { backgroundColor: c.backdrop }]}><SafeAreaView edges={["bottom"]} style={[styles.panel, { backgroundColor: c.surface }]}>
        <View style={styles.panelHeading}><Text variant="titleLarge">{panel === "sort" ? t("ترتيب", "Sort") : t("تصفية", "Filter")}</Text><IconButton icon="close" accessibilityLabel={t("إغلاق", "Close")} onPress={() => setPanel(null)} /></View>
        {panel === "sort" ? sorts.map((s) => <Button key={s.key} mode={sort === s.key ? "contained-tonal" : "text"} onPress={() => { props.onSort(s.key); setPanel(null); }}>{s.label}</Button>) : <Button icon={available ? "checkbox-marked" : "checkbox-blank-outline"} onPress={props.onAvailable}>{t("المتاح فقط", "Available only")}</Button>}
        <Button mode="contained" onPress={() => setPanel(null)}>{t("عرض المنتجات", "Show products")}</Button>
      </SafeAreaView></View>
    </SafeModal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, searchRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingBottom: 10, gap: 4 }, search: { flex: 1, minWidth: 0, fontSize: 14 },
  identity: { flexDirection: "row", alignItems: "center", gap: 10, padding: 16 }, title: { flex: 1, minWidth: 0, gap: 4 }, logo: { width: 40, height: 40, borderRadius: 8 },
  categories: { paddingHorizontal: 12, paddingVertical: 16, gap: 8 }, category: { width: 96, alignItems: "center", paddingTop: 12 }, diamond: { position: "absolute", top: 22, width: 52, height: 52, transform: [{ rotate: "45deg" }] }, categoryImage: { width: 80, height: 80 }, categoryButton: { minHeight: 48 }, categoryLabel: { fontSize: 12, marginHorizontal: 2 },
  filters: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingBottom: 16, flexWrap: "wrap" }, list: { paddingBottom: 140 }, row: { gap: 12, paddingHorizontal: 12, marginBottom: 12 },
  product: { flex: 1, minWidth: 0, borderRadius: 8, borderWidth: 1, overflow: "hidden" }, imageBox: { aspectRatio: 1, alignItems: "center", justifyContent: "center" }, productImage: { width: "86%", height: "86%" }, heart: { position: "absolute", top: 4, start: 0, margin: 4 }, details: { padding: 10, gap: 8 }, name: { minHeight: 66, textAlign: "left" }, description: { minHeight: 36 }, add: { minHeight: 44 }, addLabel: { fontSize: 11, marginHorizontal: 4 }, addButton: { borderRadius: 8 }, empty: { textAlign: "center", padding: 32 }, modal: { flex: 1, justifyContent: "flex-end" }, panel: { padding: 16, gap: 12, borderTopLeftRadius: 8, borderTopRightRadius: 8 }, panelHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});