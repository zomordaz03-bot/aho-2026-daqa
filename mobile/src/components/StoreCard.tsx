import { memo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { storeQuery } from "@/lib/queries";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import { AppImage } from "./AppImage";
import { storePhoto } from "@/lib/pharmacy-images";
import { formatEGP } from "@/lib/format";
import { favorites, useFavorites } from "@/lib/favorites";
import { ACCENT, radius, shadow } from "@/lib/theme";
import type { Store } from "@/lib/types";

const FALLBACK =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=70";

/** Mirrors the website's home store card: cover, round logo, rating pill, meta row. */
function StoreCardBase({ store, onPress }: { store: Store; onPress: () => void }) {
  const qc = useQueryClient();
  const theme = useTheme();
  const favs = useFavorites();
  const isFav = favs.stores.includes(store._id);
  const eta = store.etaMinutes ?? 30;
  const c = theme.colors;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => { void qc.prefetchQuery(storeQuery(store._id)); }}
      accessibilityRole="button"
      accessibilityLabel={`${store.name}. التوصيل خلال ${eta} دقيقة. رسوم التوصيل ${formatEGP(store.deliveryFee)}${store.isOpen ? "" : ". مغلق الآن"}`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.surface, borderColor: c.outlineVariant, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      <View style={styles.coverWrap}>
        <AppImage {...storePhoto(store)} fallback={FALLBACK} style={styles.cover} recyclingKey={store._id} decorative />
        <View style={styles.scrim} pointerEvents="none" />
        <Pressable
          onPress={() => favorites.toggleStore(store._id)}
          hitSlop={8}
          accessibilityLabel={isFav ? `إزالة ${store.name} من المفضلة` : `حفظ ${store.name} في المفضلة`}
          style={[styles.fav, { backgroundColor: c.surface }]}
        >
          <MaterialCommunityIcons name={isFav ? "heart" : "heart-outline"} size={18} color={isFav ? ACCENT : c.primary} />
        </Pressable>
        {!store.isOpen && (
          <View style={styles.closed}>
            <Text style={styles.closedText}>مغلق الآن</Text>
          </View>
        )}
        {store.isOpen && store.deliveryFee === 0 && (
          <View style={styles.free}>
            <MaterialCommunityIcons name="moped" size={12} color="#fff" />
            <Text style={styles.freeText}>توصيل مجاني</Text>
          </View>
        )}
        <AppImage {...storePhoto(store, true)} fallback={FALLBACK} style={[styles.logo, { borderColor: c.surface, backgroundColor: c.surface }]} decorative />
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[styles.name, { color: c.onSurface }]}>{store.name}</Text>
            {!!store.description && (
              <Text numberOfLines={1} style={[styles.desc, { color: c.onSurfaceVariant }]}>{store.description}</Text>
            )}
          </View>
          {typeof store.rating === "number" && (
            <View style={[styles.rating, { backgroundColor: c.surfaceVariant }]}>
              <MaterialCommunityIcons name="star" size={14} color={ACCENT} />
              <Text style={[styles.ratingText, { color: c.onSurface }]}>{store.rating.toFixed(1)}</Text>
            </View>
          )}
        </View>
        <View style={styles.meta}>
          <MaterialCommunityIcons name="clock-outline" size={14} color={c.onSurfaceVariant} />
          <Text style={[styles.metaText, { color: c.onSurfaceVariant }]}>{eta} د</Text>
          <View style={[styles.dot, { backgroundColor: c.outline }]} />
          <Text style={[styles.metaText, { color: c.onSurfaceVariant }]}>توصيل {formatEGP(store.deliveryFee)}</Text>
          {typeof store.minOrder === "number" && store.minOrder > 0 && (
            <>
              <View style={[styles.dot, { backgroundColor: c.outline }]} />
              <Text style={[styles.metaText, { color: c.onSurfaceVariant }]}>حد أدنى {formatEGP(store.minOrder)}</Text>
            </>
          )}
          <MaterialCommunityIcons name="chevron-left" size={18} color={c.primary} style={{ marginStart: "auto" }} />
        </View>
      </View>
    </Pressable>
  );
}

export const StoreCard = memo(StoreCardBase);

/** Small horizontal card used in the "featured" row, like the website. */
export function StoreCardCompact({ store, onPress }: { store: Store; onPress: () => void }) {
  const qc = useQueryClient();
  const c = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => { void qc.prefetchQuery(storeQuery(store._id)); }}
      accessibilityRole="button"
      accessibilityLabel={store.name}
      style={({ pressed }) => [
        styles.compact,
        { backgroundColor: c.surface, borderColor: c.outlineVariant, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <View style={{ height: 112 }}>
        <AppImage {...storePhoto(store)} fallback={FALLBACK} style={StyleSheet.absoluteFill} recyclingKey={store._id} decorative />
        <View style={styles.scrim} pointerEvents="none" />
        <AppImage {...storePhoto(store, true)} fallback={FALLBACK} style={[styles.logoSm, { borderColor: c.surface, backgroundColor: c.surface }]} decorative />
      </View>
      <View style={{ padding: 12 }}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={[styles.compactName, { color: c.onSurface }]}>{store.name}</Text>
          {typeof store.rating === "number" && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
              <MaterialCommunityIcons name="star" size={12} color={ACCENT} />
              <Text style={{ fontSize: 12, fontWeight: "600", color: c.onSurface }}>{store.rating.toFixed(1)}</Text>
            </View>
          )}
        </View>
        <View style={[styles.meta, { marginTop: 8 }]}>
          <MaterialCommunityIcons name="clock-outline" size={12} color={c.onSurfaceVariant} />
          <Text style={{ fontSize: 11, color: c.onSurfaceVariant }}>
            {store.etaMinutes ?? 30} د · {formatEGP(store.deliveryFee)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: "hidden", marginBottom: 16, ...shadow.card },
  coverWrap: { height: 176 },
  cover: { ...StyleSheet.absoluteFillObject, backgroundColor: "#e2e8f0" },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.22)" },
  fav: {
    position: "absolute",
    top: 12,
    start: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.92,
  },
  closed: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.45)" },
  closedText: { backgroundColor: "#DC2626", color: "#fff", fontWeight: "900", fontSize: 12, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, overflow: "hidden" },
  free: { position: "absolute", bottom: 12, start: 12, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(16,185,129,0.95)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  freeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  logo: { position: "absolute", bottom: -24, end: 16, width: 64, height: 64, borderRadius: 32, borderWidth: 4 },
  logoSm: { position: "absolute", bottom: 8, end: 8, width: 40, height: 40, borderRadius: 20, borderWidth: 2 },
  body: { padding: 16, paddingTop: 28 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  name: { fontSize: 16, lineHeight: 28, fontWeight: "700", textAlign: "left" },
  desc: { fontSize: 12, marginTop: 2, textAlign: "left" },
  rating: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  ratingText: { fontSize: 12, fontWeight: "700" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12, flexWrap: "wrap" },
  metaText: { fontSize: 12 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  compact: { width: 224, borderRadius: radius.lg, borderWidth: 1, overflow: "hidden", ...shadow.card },
  compactName: { flex: 1, fontSize: 14, fontWeight: "700", textAlign: "left" },
});
