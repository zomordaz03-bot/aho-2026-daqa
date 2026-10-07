import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { AppImage } from "@/components/AppImage";
import { MaterialCommunityIcons } from "@/components/Icon";
import { POSTERS } from "@/lib/promo";
import { BRAND } from "@/lib/theme";

/** "اكتشف مع أهو" — story-style portrait posters with a full-screen viewer, like the website. */
export function PromoPosters() {
  const c = useTheme().colors;
  const [open, setOpen] = useState<number | null>(null);

  return (
    <View style={{ marginTop: 20 }}>
      <Text style={[styles.title, { color: c.onSurface }]}>اكتشف مع أهو</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {POSTERS.map((p, i) => (
          <Pressable key={p.id} onPress={() => setOpen(i)} accessibilityRole="button" accessibilityLabel={p.label} style={styles.card}>
            <AppImage uri={p.src} style={StyleSheet.absoluteFill} contentFit="contain" recyclingKey={p.id} decorative />
          </Pressable>
        ))}
      </ScrollView>

      <Modal visible={open !== null} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={styles.viewer} onPress={() => setOpen((v) => (v === null ? null : (v + 1) % POSTERS.length))}>
          {open !== null && (
            <AppImage uri={POSTERS[open].src} style={styles.full} contentFit="contain" accessibilityLabel={POSTERS[open].label} />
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
    borderColor: "rgba(29,78,216,0.2)",
    backgroundColor: BRAND,
    elevation: 3,
  },
  viewer: { flex: 1, backgroundColor: "rgba(17,24,39,0.92)", alignItems: "center", justifyContent: "center", padding: 16 },
  full: { width: "100%", height: "100%", borderRadius: 16 },
  close: { position: "absolute", top: 48, right: 24, backgroundColor: "#fff", borderRadius: 999, padding: 8 },
});
