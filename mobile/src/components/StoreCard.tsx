import { memo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { storeQuery } from "@/lib/queries";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import { AppImage } from "./AppImage";
import { storePhoto } from "@/lib/pharmacy-images";
import { arabicDigits, formatEGP, ratingLabel } from "@/lib/format";
import { storePlaceholder } from "@/lib/store-placeholder";
import { favorites, useFavorites } from "@/lib/favorites";
import { ACCENT, radius, shadow } from "@/lib/theme";
import type { Store } from "@/lib/types";

/** Real photo when the server has one; otherwise a clear per-type icon, never a generic café photo. */
function StoreArt({ store, logo = false, style, iconSize }: { store: Store; logo?: boolean; style: object; iconSize: number }) {
  const photo = storePhoto(store, logo);
  if (photo.uri || "bundledFallback" in photo) {
    return <AppImage {...photo} style={style} recyclingKey={logo ? undefined : store._id} decorative />;
  }
  const p = storePlaceholder(store.type, store.name);
  return (
    <View style={[style, { backgroundColor: p.tint, alignItems: "center", justifyContent: "center" }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <MaterialCommunityIcons name={p.icon as never} size={iconSize} color={p.color} />
    </View>
  );
}

function hasCover(store: Store) {
  const photo = storePhoto(store);
  return !!photo.uri || "bundledFallback" in photo;
}

function FavButton({ store, size = 36 }: { store: Store; size?: number }) {
  const c = useTheme().colors;
  const favs = useFavorites();
  const isFav = favs.stores.includes(store._id);
  return (
    <Pressable
      onPress={() => favorites.toggleStore(store._id)}
      hitSlop={8}
      accessibilityLabel={isFav ? `إزالة ${store.name} من المفضلة` : `حفظ ${store.name} في المفضلة`}
      style={[styles.fav, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface }]}
    >
      <MaterialCommunityIcons name={isFav ? "heart" : "heart-outline"} size={size / 2} color={isFav ? ACCENT : c.primary} />
    </Pressable>
  );
}

function RatingBadge({ rating, small = false }: { rating?: number; small?: boolean }) {
  const c = useTheme().colors;
  const label = ratingLabel(rating);
  return (
    <View style={[styles.rating, small && styles.ratingSm, { backgroundColor: label ? c.surfaceVariant : "#E6F6EC" }]}>
      {label && <MaterialCommunityIcons name="star" size={small ? 12 : 14} color={ACCENT} />}
      <Text style={[styles.ratingText, small && { fontSize: 11 }, { color: label ? c.onSurface : "#1F8A4C" }]}>{label ?? "جديد"}</Text>
    </View>
  );
}

/** Mirrors the website's home store card: cover, round logo, rating pill, meta row. */
function StoreCardBase({ store, onPress }: { store: Store; onPress: () => void }) {
  const qc = useQueryClient();
  const theme = useTheme();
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
        !store.isOpen && styles.dim,
      ]}
    >
      <View style={styles.coverWrap}>
        <StoreArt store={store} style={styles.cover} iconSize={56} />
        {hasCover(store) && <View style={styles.scrim} pointerEvents="none" />}
        <FavButton store={store} />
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
        <StoreArt store={store} logo style={[styles.logo, { borderColor: c.surface, backgroundColor: c.surface }]} iconSize={26} />
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[styles.name, { color: c.onSurface }]}>{store.name}</Text>
            {!!store.description && (
              <Text numberOfLines={1} style={[styles.desc, { color: c.onSurfaceVariant }]}>{store.description}</Text>
            )}
          </View>
          <RatingBadge rating={store.rating} />
        </View>
        <View style={styles.meta}>
          <MaterialCommunityIcons name="clock-outline" size={14} color={c.onSurfaceVariant} />
          <Text style={[styles.metaText, { color: c.onSurfaceVariant }]}>{arabicDigits(eta)} د</Text>
          <View style={[styles.dot, { backgroundColor: c.outline }]} />
          {store.deliveryFee === 0 ? (
            <Text style={[styles.metaText, styles.freeMeta]}>توصيل مجاني</Text>
          ) : (
            <Text style={[styles.metaText, { color: c.onSurfaceVariant }]}>توصيل {formatEGP(store.deliveryFee)}</Text>
          )}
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
      accessibilityLabel={`${store.name}${store.isOpen ? "" : ". مغلق الآن"}`}
      style={({ pressed }) => [
        styles.compact,
        { backgroundColor: c.surface, borderColor: c.outlineVariant, transform: [{ scale: pressed ? 0.97 : 1 }] },
        !store.isOpen && styles.dim,
      ]}
    >
      <View style={{ height: 112 }}>
        <StoreArt store={store} style={StyleSheet.absoluteFill} iconSize={40} />
        {hasCover(store) && <View style={styles.scrim} pointerEvents="none" />}
        <FavButton store={store} size={32} />
        {!store.isOpen && (
          <View style={styles.closedSm}>
            <Text style={styles.closedText}>مغلق الآن</Text>
          </View>
        )}
        <StoreArt store={store} logo style={[styles.logoSm, { borderColor: c.surface, backgroundColor: c.surface }]} iconSize={18} />
      </View>
      <View style={{ padding: 12 }}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={[styles.compactName, { color: c.onSurface }]}>{store.name}</Text>
          <RatingBadge rating={store.rating} small />
        </View>
        <View style={[styles.meta, { marginTop: 8 }]}>
          <MaterialCommunityIcons name="clock-outline" size={12} color={c.onSurfaceVariant} />
          <Text style={{ fontSize: 11, color: c.onSurfaceVariant }}>
            {arabicDigits(store.etaMinutes ?? 30)} د · </Text>
          {store.deliveryFee === 0
            ? <Text style={[{ fontSize: 11 }, styles.freeMeta]}>توصيل مجاني</Text>
            : <Text style={{ fontSize: 11, color: c.onSurfaceVariant }}>{formatEGP(store.deliveryFee)}</Text>}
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
    zIndex: 2,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.92,
  },
  closed: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.45)" },
  closedText: { backgroundColor: "#DC2626", color: "#fff", fontWeight: "900", fontSize: 12, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, overflow: "hidden" },
  free: { position: "absolute", bottom: 12, start: 12, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(16,185,129,0.95)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  dim: { opacity: 0.72 },
  freeMeta: { color: "#1F8A4C", fontWeight: "700" },
  closedSm: { position: "absolute", top: 10, end: 10, zIndex: 2 },
  freeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  logo: { position: "absolute", bottom: -24, end: 16, width: 64, height: 64, borderRadius: 32, borderWidth: 4 },
  logoSm: { position: "absolute", bottom: 8, end: 8, width: 40, height: 40, borderRadius: 20, borderWidth: 2 },
  body: { padding: 16, paddingTop: 28 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  name: { fontSize: 16, lineHeight: 28, fontWeight: "700", textAlign: "left" },
  desc: { fontSize: 12, marginTop: 2, textAlign: "left" },
  rating: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  ratingSm: { paddingHorizontal: 6, paddingVertical: 2 },
  ratingText: { fontSize: 12, fontWeight: "700" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12, flexWrap: "wrap" },
  metaText: { fontSize: 12 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  compact: { width: 224, borderRadius: radius.lg, borderWidth: 1, overflow: "hidden", ...shadow.card },
  compactName: { flex: 1, fontSize: 14, fontWeight: "700", textAlign: "left" },
});
