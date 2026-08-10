import { Image } from "expo-image";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Card, Chip, IconButton, Text, useTheme } from "react-native-paper";
import { formatEGP } from "@/lib/format";
import { favorites, useFavorites } from "@/lib/favorites";
import type { Store } from "@/lib/types";

const FALLBACK =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=70";

function StoreCardBase({ store, onPress }: { store: Store; onPress: () => void }) {
  const theme = useTheme();
  const favs = useFavorites();
  const isFav = favs.stores.includes(store._id);

  return (
    <Card style={styles.card} mode="elevated" onPress={onPress}>
      <View>
        <Image
          source={{ uri: store.cover || store.logo || FALLBACK }}
          style={styles.cover}
          contentFit="cover"
          transition={200}
        />
        <IconButton
          icon={isFav ? "heart" : "heart-outline"}
          iconColor={isFav ? theme.colors.error : "#fff"}
          size={20}
          style={[styles.fav, { backgroundColor: "rgba(0,0,0,0.35)" }]}
          onPress={() => favorites.toggleStore(store._id)}
          accessibilityLabel="حفظ في المفضلة"
        />
        {!store.isOpen && (
          <View style={styles.closed}>
            <Text variant="labelLarge" style={{ color: "#fff" }}>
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
        <View style={styles.meta}>
          <Chip compact icon="star" textStyle={styles.chipText}>
            {(store.rating ?? 4.5).toFixed(1)}
          </Chip>
          <Chip compact icon="clock-outline" textStyle={styles.chipText}>
            {store.etaMinutes ?? 30} د
          </Chip>
          <Chip compact icon="motorbike" textStyle={styles.chipText}>
            {formatEGP(store.deliveryFee)}
          </Chip>
        </View>
      </Card.Content>
    </Card>
  );
}

export const StoreCard = memo(StoreCardBase);

const styles = StyleSheet.create({
  card: { marginBottom: 14, borderRadius: 18, overflow: "hidden" },
  cover: { width: "100%", height: 150, backgroundColor: "#e2e8f0" },
  fav: { position: "absolute", top: 6, insetInlineEnd: 6, margin: 0 },
  closed: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15,23,42,0.55)",
  },
  content: { paddingVertical: 10, gap: 4 },
  meta: { flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" },
  chipText: { fontSize: 11 },
});
