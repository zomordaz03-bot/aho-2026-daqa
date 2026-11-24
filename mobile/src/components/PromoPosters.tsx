import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { AppImage } from "@/components/AppImage";
import { MaterialCommunityIcons } from "@/components/Icon";
import { POSTERS as BUILT_IN } from "@/lib/promo";
import { BRAND, brandTint } from "@/lib/theme";
import { useAppContent } from "@/lib/app-content";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { storeQuery } from "@/lib/queries";

/** Home poster row (dashboard-managed) — story-style portrait posters with a full-screen viewer, like the website. */
export function PromoPosters() {
  const router = useRouter();
  const qc = useQueryClient();
  const c = useTheme().colors;
  const [open, setOpen] = useState<number | null>(null);
  // Dashboard posters replace the built-in set as soon as any are published.
  const managed = useAppContent("discover").filter((p) => p.image).map((p) => ({ id: p.id, src: p.image as string, label: p.title, storeId: p.storeId }));
  const POSTERS = managed.length ? managed : BUILT_IN.map((p) => ({ ...p, storeId: null }));
  const selected = open === null ? undefined : POSTERS[open];

  return (
    <View style={{ marginTop: 20 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {POSTERS.map((p, i) => (
          <Pressable key={p.id} onPressIn={() => { if (p.storeId) void qc.prefetchQuery(storeQuery(p.storeId)); }} onPress={() => p.storeId ? router.push(`/store/${p.storeId}`) : setOpen(i)} accessibilityRole="button" accessibilityLabel={p.label} style={styles.card}>
            <AppImage uri={p.src} bundledFallback={require("../../assets/categories/market.jpg")} style={StyleSheet.absoluteFill} contentFit="contain" recyclingKey={p.id} decorative />
          </Pressable>
        ))}
      </ScrollView>

      <Modal visible={!!selected} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={styles.viewer} onPress={() => setOpen((v) => (v === null ? null : (v + 1) % POSTERS.length))}>
          {selected && (
            <AppImage uri={selected.src} bundledFallback={require("../../assets/categories/market.jpg")} style={styles.full} contentFit="contain" accessibilityLabel={selected.label} />
          )}
          <Pressable onPress={() => setOpen(null)} style={styles.close} hitSlop={10} accessibilityRole="button" accessibilityLabel="إغلاق">
            <MaterialCommunityIcons name="close" size={22} color="#111827" />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: "900", paddingHorizontal: 16, marginBottom: 12, textAlign: "left" },
  row: { gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  card: {
    width: 128,
    aspectRatio: 9 / 16,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: brandTint(0.2),
    backgroundColor: BRAND,
    elevation: 3,
  },
  viewer: { flex: 1, backgroundColor: "rgba(17,24,39,0.92)", alignItems: "center", justifyContent: "center", padding: 16 },
  full: { width: "100%", height: "100%", borderRadius: 16 },
  close: { position: "absolute", top: 48, end: 24, backgroundColor: "#fff", borderRadius: 999, padding: 8 },
});
