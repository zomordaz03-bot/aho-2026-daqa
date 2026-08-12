import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Card, Chip, IconButton, Text, useTheme } from "react-native-paper";
import { AppImage } from "./AppImage";
import { formatEGP } from "@/lib/format";
import { favorites, useFavorites } from "@/lib/favorites";
import { radius, spacing, TAP_MIN } from "@/lib/theme";
import type { Store } from "@/lib/types";

const FALLBACK =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=70";

function StoreCardBase({ store, onPress }: { store: Store; onPress: () => void }) {
  const theme = useTheme();
  const favs = useFavorites();
  const isFav = favs.stores.includes(store._id);
  const eta = store.etaMinutes ?? 30;
  const rating = (store.rating ?? 4.5).toFixed(1);

  return (
    <Card
      style={styles.card}
      mode="elevated"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${store.name}. تقييم ${rating}. التوصيل خلال ${eta} دقيقة. رسوم التوصيل ${formatEGP(
        store.deliveryFee,
      )}${store.isOpen ? "" : ". مغلق حالياً"}`}
      accessibilityHint="افتح المتجر لعرض المنيو"
    >
      <View>
        <AppImage
          uri={store.cover || store.logo}
          fallback={FALLBACK}
          style={styles.cover}
          recyclingKey={store._id}
          decorative
        />
        <IconButton
          icon={isFav ? "heart" : "heart-outline"}
          iconColor={isFav ? theme.colors.error : "#fff"}
          size={20}
          style={styles.fav}
          onPress={() => favorites.toggleStore(store._id)}
          accessibilityLabel={
            isFav ? `إزالة ${store.name} من المفضلة` : `حفظ ${store.name} في المفضلة`
          }
        />
        {!store.isOpen && (
          <View style={styles.closed}>
            <Text variant="labelLarge" style={styles.closedText}>
              مغلق حالياً
            </Text>
          </View>
        )}
      </View>
      <Card.Content style={styles.content}>
        <Text variant="titleMedium" numberOfLines={1}>
          {store.name}
        </Text>
        <Text
          variant="bodySmall"
          numberOfLines={1}
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          {store.description || "توصيل سريع في الدقهلية"}
        </Text>
        <View
          style={styles.meta}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Chip compact icon="star" textStyle={styles.chipText}>
            {rating}
          </Chip>
          <Chip compact icon="clock-outline" textStyle={styles.chipText}>
            {eta} د
          </Chip>
          <Chip compact icon="motorbike" textStyle={styles.chipText}>
            {formatEGP(store.deliveryFee)}
          </Chip>
        </View>
      </Card.Content>
    </Card>
  );
}

export const StoreCard = memo(
  StoreCardBase,
  (a, b) =>
    a.store._id === b.store._id &&
    a.store.isOpen === b.store.isOpen &&
    a.store.rating === b.store.rating &&
    a.store.deliveryFee === b.store.deliveryFee,
);

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md, borderRadius: radius.xl, overflow: "hidden" },
  cover: { width: "100%", height: 150, backgroundColor: "#e2e8f0" },
  fav: {
    position: "absolute",
    top: spacing.xs,
    insetInlineEnd: spacing.xs,
    margin: 0,
    minWidth: TAP_MIN,
    minHeight: TAP_MIN,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  closed: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15,23,42,0.55)",
  },
  closedText: { color: "#fff" },
  content: { paddingVertical: spacing.md, gap: spacing.xs },
  meta: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs, flexWrap: "wrap" },
  chipText: { fontSize: 11 },
});
