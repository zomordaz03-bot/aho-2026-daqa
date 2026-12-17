import { useEffect, useRef, useState } from "react";
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useTheme } from "react-native-paper";
import { useIsFocused } from "@react-navigation/native";
import { AppImage } from "@/components/AppImage";
import { PressableScale } from "@/components/PressableScale";
import { POSTERS as BUILT_IN } from "@/lib/promo";
import { brandTint } from "@/lib/theme";
import { radii, space, textStartAlign, typeScale } from "@/lib/design-tokens";
import { usePrefs } from "@/lib/prefs";
import { useAppContent } from "@/lib/app-content";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { storeQuery } from "@/lib/queries";

/** Home poster row; dashboard-managed artwork replaces the built-in set when published. */
/** Built-in posters that stand for a home section open that section; others are not tappable. */
const POSTER_SECTION: Record<string, string> = { food: "restaurant", market: "grocery", pharmacy: "pharmacy" };

export function PromoPosters({ onSection }: { onSection?: (type: string) => void }) {
  const router = useRouter();
  const c = useTheme().colors;
  const { language } = usePrefs();
  const align = textStartAlign(language);
  const qc = useQueryClient();
  // Dashboard posters replace the built-in set as soon as any are published.
  const managed = useAppContent("discover").filter((p) => p.image).map((p) => ({ id: p.id, src: p.image as string, label: p.title, storeId: p.storeId }));
  const POSTERS = managed.length ? managed : BUILT_IN.map((p) => ({ ...p, storeId: null }));
  const { width } = useWindowDimensions();
  const cardW = Math.round(width * 0.7);
  const step = cardW + space.md;
  const list = useRef<FlatList<(typeof POSTERS)[number]>>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const focused = useIsFocused();

  // Moving slider: advance one poster every few seconds; pause while the customer swipes or views.
  useEffect(() => {
    if (!focused || paused || POSTERS.length < 2) return;
    const t = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % POSTERS.length;
        list.current?.scrollToOffset({ offset: next * step, animated: true });
        return next;
      });
    }, 3500);
    return () => clearInterval(t);
  }, [focused, paused, POSTERS.length, step]);

  return (
    <View style={{ marginTop: space.section }}>
      <Text style={[styles.title, { color: c.onSurface, textAlign: align }]}>اكتشف مع أهو</Text>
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
              <PressableScale disabled={!action} onPressIn={() => { if (p.storeId) void qc.prefetchQuery(storeQuery(p.storeId)); }} onPress={action} accessibilityRole={action ? "button" : "image"} accessibilityLabel={p.label} style={[styles.card, { width: cardW, backgroundColor: c.surfaceVariant }]}>
                <AppImage uri={p.src} bundledFallback={require("../../assets/categories/market.webp")} style={[StyleSheet.absoluteFill, styles.artwork]} contentFit="contain" recyclingKey={p.id} decorative />
              </PressableScale>
            );
          })()
        )}
      />
      {POSTERS.length > 1 && (
        <View style={styles.dots}>
          {POSTERS.map((p, i) => (
            <View key={p.id} style={[styles.dot, { backgroundColor: brandTint(0.25) }, i === index && [styles.dotOn, { backgroundColor: c.primary }]]} />
          ))}
        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  title: { ...typeScale.sectionTitle, paddingHorizontal: space.screen, marginBottom: space.md },
  dots: { flexDirection: "row", justifyContent: "center", gap: space.xs, marginTop: space.sm },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotOn: { width: 18 },
  row: { gap: space.md, paddingHorizontal: space.screen, paddingBottom: space.sm },
  artwork: { transform: [{ scale: 1.04 }] },
  card: {
    aspectRatio: 4 / 5,
    borderRadius: radii.poster,
    overflow: "hidden",
  },
});
