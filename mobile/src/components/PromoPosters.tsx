import { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useTheme } from "react-native-paper";
import { useIsFocused } from "@react-navigation/native";
import { AppImage } from "@/components/AppImage";
import { POSTERS as BUILT_IN } from "@/lib/promo";
import { BRAND, brandTint } from "@/lib/theme";
import { useAppContent } from "@/lib/app-content";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { storeQuery } from "@/lib/queries";
import { AnimatedPromoModal } from "./AnimatedPromoModal";

/** Home poster row (dashboard-managed) — story-style portrait posters with a full-screen viewer, like the website. */
/** Built-in posters that stand for a home section open that section; others are not tappable. */
const POSTER_SECTION: Record<string, string> = { food: "restaurant", market: "grocery", pharmacy: "pharmacy" };

export function PromoPosters({ onSection }: { onSection?: (type: string) => void }) {
  const router = useRouter();
  const c = useTheme().colors;
  const qc = useQueryClient();
  const [open, setOpen] = useState<number | null>(null);
  // Dashboard posters replace the built-in set as soon as any are published.
  const managed = useAppContent("discover").filter((p) => p.image).map((p) => ({ id: p.id, src: p.image as string, label: p.title, storeId: p.storeId }));
  const POSTERS = managed.length ? managed : BUILT_IN.map((p) => ({ ...p, storeId: null }));
  const selected = open === null ? undefined : POSTERS[open];
  const { width } = useWindowDimensions();
  const cardW = Math.round(width * 0.75);
  const step = cardW + 12;
  const list = useRef<FlatList<(typeof POSTERS)[number]>>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const focused = useIsFocused();

  // Moving slider: advance one poster every few seconds; pause while the customer swipes or views.
  useEffect(() => {
    if (!focused || paused || open !== null || POSTERS.length < 2) return;
    const t = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % POSTERS.length;
        list.current?.scrollToOffset({ offset: next * step, animated: true });
        return next;
      });
    }, 3500);
    return () => clearInterval(t);
  }, [focused, paused, open, POSTERS.length, step]);

  return (
    <View style={{ marginTop: 20 }}>
      <Text style={[styles.title, { color: c.onSurface }]}>اكتشف مع أهو</Text>
      <FlatList
        ref={list}
        horizontal
        data={POSTERS}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        snapToInterval={step}
        decelerationRate="fast"
        getItemLayout={(_, i) => ({ length: step, offset: step * i, index: i })}
        onScrollBeginDrag={() => setPaused(true)}
        snapToAlignment="start"
        disableIntervalMomentum
        onMomentumScrollEnd={(e) => { setIndex(Math.min(POSTERS.length - 1, Math.max(0, Math.round(Math.abs(e.nativeEvent.contentOffset.x) / step)))); setPaused(false); }}
        renderItem={({ item: p, index: i }) => (
          (() => {
            const section = POSTER_SECTION[p.id];
            const action = p.storeId ? () => router.push(`/store/${p.storeId}`) : section && onSection ? () => onSection(section) : undefined;
            return (
              <Pressable disabled={!action} onPressIn={() => { if (p.storeId) void qc.prefetchQuery(storeQuery(p.storeId)); }} onPress={action} accessibilityRole={action ? "button" : "image"} accessibilityLabel={p.label} style={[styles.card, { width: cardW }]}>
                <AppImage uri={p.src} bundledFallback={require("../../assets/categories/market.jpg")} style={StyleSheet.absoluteFill} contentFit="cover" recyclingKey={p.id} decorative />
              </Pressable>
            );
          })()
        )}
      />
      {POSTERS.length > 1 && (
        <View style={styles.dots}>
          {POSTERS.map((p, i) => (
            <View key={p.id} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
      )}

      {selected && <AnimatedPromoModal image={selected.src} title={selected.label} index={open ?? 0} total={POSTERS.length} onClose={() => setOpen(null)} onNext={() => setOpen(v => v === null ? null : (v + 1) % POSTERS.length)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "700", paddingHorizontal: 16, marginBottom: 12, textAlign: "left" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: brandTint(0.25) },
  dotOn: { width: 18, backgroundColor: BRAND },
  row: { gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  card: {
    aspectRatio: 9 / 16,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: brandTint(0.08),
  },
  viewer: { flex: 1, backgroundColor: "rgba(17,24,39,0.92)", alignItems: "center", justifyContent: "center", padding: 16 },
  full: { width: "100%", height: "100%", borderRadius: 16 },
  close: { position: "absolute", top: 48, end: 24, backgroundColor: "#fff", borderRadius: 999, padding: 8 },
});
