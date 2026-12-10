import { memo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { storeQuery } from "@/lib/queries";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import { AppImage } from "./AppImage";
import { PressableScale } from "./PressableScale";
import { storePhoto } from "@/lib/pharmacy-images";
import { arabicDigits, formatEGP, ratingLabel } from "@/lib/format";
import { storePlaceholder } from "@/lib/store-placeholder";
import { favorites, useFavorites } from "@/lib/favorites";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, ACCENT_CONTAINER, ACCENT_CONTAINER_ON, BRAND, BRAND_CONTAINER } from "@/lib/theme";
import { elevation, iconSize, radii, semanticColors, space, TAP_TARGET, textStartAlign, typeScale } from "@/lib/design-tokens";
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

function FavButton({ store }: { store: Store }) {
  const c = useTheme().colors;
  const favs = useFavorites();
  const isFav = favs.stores.includes(store._id);
  return (
    <Pressable
      onPress={() => favorites.toggleStore(store._id)}
      accessibilityRole="button"
      accessibilityLabel={isFav ? `إزالة ${store.name} من المفضلة` : `حفظ ${store.name} في المفضلة`}
      style={styles.favHit}
    >
      <View style={[styles.favCircle, { backgroundColor: c.surface }]}>
        <MaterialCommunityIcons
          name={isFav ? "heart" : "heart-outline"}
          size={iconSize.inline}
          color={isFav ? ACCENT : c.onSurfaceVariant}
        />
      </View>
    </Pressable>
  );
}

function StatusBadge({ label, bg, color }: { label: string; bg: string; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text numberOfLines={1} style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

/** Unified home store card: 16:9 cover, 44px overlapping logo, unified badges, single meta row. */
function StoreCardBase({ store, onPress }: { store: Store; onPress: () => void }) {
  const qc = useQueryClient();
  const theme = useTheme();
  const { language } = usePrefs();
  const eta = store.etaMinutes ?? 30;
  const c = theme.colors;
  const status = semanticColors(theme.dark);
  const align = textStartAlign(language);
  const rating = ratingLabel(store.rating);

  return (
    <PressableScale
      onPress={onPress}
      onPressIn={() => { void qc.prefetchQuery(storeQuery(store._id)); }}
      accessibilityRole="button"
      accessibilityLabel={`${store.name}. التوصيل خلال ${eta} دقيقة. رسوم التوصيل ${formatEGP(store.deliveryFee)}${store.isOpen ? "" : ". مغلق"}`}
      style={[
        styles.card,
        { backgroundColor: c.surface, borderColor: c.outlineVariant },
        !store.isOpen && styles.dim,
      ]}
    >
      <View style={styles.coverWrap}>
        <View style={[styles.coverClip, { backgroundColor: c.surfaceVariant }]}>
          <StoreArt store={store} style={StyleSheet.absoluteFill} iconSize={48} />
          {hasCover(store) && <View style={styles.scrim} pointerEvents="none" />}
        </View>
        <FavButton store={store} />
        <View style={styles.badges} pointerEvents="none">
          {!store.isOpen && <StatusBadge label="مغلق" bg={status.closedBg} color={status.closedText} />}
          {store.isOpen && store.deliveryFee === 0 && <StatusBadge label="توصيل مجاني" bg={BRAND_CONTAINER} color={BRAND} />}
          {!rating && <StatusBadge label="جديد" bg={ACCENT_CONTAINER} color={ACCENT_CONTAINER_ON} />}
        </View>
        <View style={[styles.logoWrap, { borderColor: c.surface, backgroundColor: c.surface }]}>
          <StoreArt store={store} logo style={styles.logoImg} iconSize={20} />
        </View>
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.name, { color: c.onSurface, textAlign: align }]}>{store.name}</Text>
        {!!store.description && (
          <Text numberOfLines={1} style={[styles.desc, { color: c.onSurfaceVariant, textAlign: align }]}>{store.description}</Text>
        )}
        <View style={styles.meta}>
          <MaterialCommunityIcons name="clock-outline" size={iconSize.inline} color={c.onSurfaceVariant} />
          <Text numberOfLines={1} style={[styles.metaText, { color: c.onSurfaceVariant }]}>{arabicDigits(eta)} د</Text>
          <Text style={[styles.sep, { color: c.outline }]}>·</Text>
          <MaterialCommunityIcons name="moped-outline" size={iconSize.inline} color={store.deliveryFee === 0 ? c.primary : c.onSurfaceVariant} />
          {store.deliveryFee === 0 ? (
            <Text numberOfLines={1} style={[styles.metaText, { color: c.primary, fontWeight: "700" }]}>توصيل مجاني</Text>
          ) : (
            <Text numberOfLines={1} style={[styles.metaText, { color: c.onSurfaceVariant }]}>{formatEGP(store.deliveryFee)}</Text>
          )}
          {rating && (
            <>
              <Text style={[styles.sep, { color: c.outline }]}>·</Text>
              <View style={styles.rateBadge}>
                <MaterialCommunityIcons name="star" size={iconSize.inline} color={ACCENT} />
                <Text numberOfLines={1} style={[styles.metaText, { color: ACCENT_CONTAINER_ON, fontWeight: "700" }]}>{rating}</Text>
              </View>
            </>
          )}
          {(store.minOrder ?? 0) > 0 && (
            <>
              <Text style={[styles.sep, { color: c.outline }]}>·</Text>
              <Text numberOfLines={1} style={[styles.metaText, { color: c.onSurfaceVariant }]}>{`حد أدنى ${formatEGP(store.minOrder)}`}</Text>
            </>
          )}
        </View>
      </View>
    </PressableScale>
  );
}

export const StoreCard = memo(StoreCardBase);

/** Small horizontal card used in the "featured" row, like the website. */
export function StoreCardCompact({ store, onPress }: { store: Store; onPress: () => void }) {
  const qc = useQueryClient();
  const theme = useTheme();
  const c = theme.colors;
  const { language } = usePrefs();
  const status = semanticColors(theme.dark);
  const align = textStartAlign(language);
  const rating = ratingLabel(store.rating);

  return (
    <PressableScale
      onPress={onPress}
      onPressIn={() => { void qc.prefetchQuery(storeQuery(store._id)); }}
      accessibilityRole="button"
      accessibilityLabel={`${store.name}${store.isOpen ? "" : ". مغلق"}`}
      style={[
        styles.compact,
        { backgroundColor: c.surface, borderColor: c.outlineVariant },
        !store.isOpen && styles.dim,
      ]}
    >
      <View style={styles.coverWrap}>
        <View style={[styles.coverClip, { backgroundColor: c.surfaceVariant }]}>
          <StoreArt store={store} style={StyleSheet.absoluteFill} iconSize={36} />
          {hasCover(store) && <View style={styles.scrim} pointerEvents="none" />}
        </View>
        <FavButton store={store} />
        <View style={styles.badges} pointerEvents="none">
          {!store.isOpen && <StatusBadge label="مغلق" bg={status.closedBg} color={status.closedText} />}
          {store.isOpen && store.deliveryFee === 0 && <StatusBadge label="توصيل مجاني" bg={BRAND_CONTAINER} color={BRAND} />}
          {!rating && <StatusBadge label="جديد" bg={ACCENT_CONTAINER} color={ACCENT_CONTAINER_ON} />}
        </View>
        <View style={[styles.logoWrap, { borderColor: c.surface, backgroundColor: c.surface }]}>
          <StoreArt store={store} logo style={styles.logoImg} iconSize={20} />
        </View>
      </View>
      <View style={styles.compactBody}>
        <Text numberOfLines={1} style={[styles.name, { color: c.onSurface, textAlign: align }]}>{store.name}</Text>
        <View style={[styles.meta, { marginTop: space.xs }]}>
          <MaterialCommunityIcons name="clock-outline" size={iconSize.inline} color={c.onSurfaceVariant} />
          <Text numberOfLines={1} style={[styles.metaText, { color: c.onSurfaceVariant }]}>{arabicDigits(store.etaMinutes ?? 30)} د</Text>
          <Text style={[styles.sep, { color: c.outline }]}>·</Text>
          {store.deliveryFee === 0 ? (
            <Text numberOfLines={1} style={[styles.metaText, { color: c.primary, fontWeight: "700" }]}>توصيل مجاني</Text>
          ) : (
            <Text numberOfLines={1} style={[styles.metaText, { color: c.onSurfaceVariant }]}>{formatEGP(store.deliveryFee)}</Text>
          )}
          {rating && (
            <>
              <Text style={[styles.sep, { color: c.outline }]}>·</Text>
              <View style={styles.rateBadge}>
                <MaterialCommunityIcons name="star" size={iconSize.inline} color={ACCENT} />
                <Text numberOfLines={1} style={[styles.metaText, { color: ACCENT_CONTAINER_ON, fontWeight: "700" }]}>{rating}</Text>
              </View>
            </>
          )}
          {(store.minOrder ?? 0) > 0 && (
            <>
              <Text style={[styles.sep, { color: c.outline }]}>·</Text>
              <Text numberOfLines={1} style={[styles.metaText, { color: c.onSurfaceVariant }]}>{`حد أدنى ${formatEGP(store.minOrder)}`}</Text>
            </>
          )}
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  rateBadge: { flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 6, paddingVertical: 1, borderRadius: radii.badge, backgroundColor: ACCENT_CONTAINER },
  card: { borderRadius: radii.card, borderWidth: 1, overflow: "hidden", marginBottom: space.lg, ...elevation.card },
  compact: { width: 248, borderRadius: radii.card, borderWidth: 1, overflow: "hidden", ...elevation.card },
  coverWrap: { aspectRatio: 16 / 9, width: "100%", zIndex: 2 },
  coverClip: { ...StyleSheet.absoluteFillObject, overflow: "hidden" },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.16)" },
  favHit: {
    position: "absolute",
    top: space.xs,
    start: space.xs,
    width: TAP_TARGET,
    height: TAP_TARGET,
    zIndex: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  favCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.94,
    ...elevation.card,
  },
  badges: {
    position: "absolute",
    top: space.md,
    end: space.md,
    zIndex: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  badge: {
    borderRadius: radii.badge,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  badgeText: { ...typeScale.caption },
  dim: { opacity: 0.72 },
  logoWrap: {
    position: "absolute",
    bottom: -22,
    end: space.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    overflow: "hidden",
    zIndex: 3,
    ...elevation.card,
  },
  logoImg: { width: "100%", height: "100%" },
  body: { padding: space.lg, paddingTop: space.xl },
  compactBody: { padding: space.md, paddingTop: space.xl },
  name: { ...typeScale.storeName },
  desc: { ...typeScale.caption, marginTop: space.xs },
  meta: { flexDirection: "row", alignItems: "center", gap: space.xs, marginTop: space.sm, flexWrap: "nowrap" },
  metaText: { ...typeScale.caption },
  sep: { ...typeScale.caption },
});
