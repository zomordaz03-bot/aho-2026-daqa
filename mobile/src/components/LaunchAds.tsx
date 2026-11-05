import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { useAppContent } from "@/lib/app-content";

// Shown once per app launch, right after the intro video, when the dashboard has ads.
let shownThisLaunch = false;

export function LaunchAds() {
  const router = useRouter();
  const ads = useAppContent("launch_ad").filter((a) => a.image);
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!shownThisLaunch && ads.length) {
      shownThisLaunch = true;
      setIndex(0);
    }
  }, [ads.length]);

  if (index === null || !ads[index]) return null;
  const ad = ads[index];
  const next = () => setIndex(index + 1 < ads.length ? index + 1 : null);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => setIndex(null)}>
      <View style={styles.backdrop}>
        <Pressable
          style={styles.card}
          onPress={() => {
            setIndex(null);
            if (ad.storeId) router.push(`/store/${ad.storeId}`);
            else next();
          }}
          accessibilityRole="button"
          accessibilityLabel={ad.title || "إعلان"}
        >
          <Image source={{ uri: ad.image as string }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        </Pressable>
        <Pressable onPress={next} style={styles.close} hitSlop={12} accessibilityRole="button" accessibilityLabel="إغلاق">
          <MaterialCommunityIcons name="close" size={22} color="#111827" />
        </Pressable>
        {ads.length > 1 && (
          <View style={styles.dots}>
            {ads.map((a, i) => <View key={a.id} style={[styles.dot, { opacity: i === index ? 1 : 0.4, width: i === index ? 20 : 6 }]} />)}
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.85)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 420, aspectRatio: 9 / 16, borderRadius: 24, overflow: "hidden", backgroundColor: "#1D4ED8" },
  close: { position: "absolute", top: 48, end: 24, backgroundColor: "#fff", borderRadius: 999, padding: 8 },
  dots: { position: "absolute", bottom: 32, flexDirection: "row", gap: 6 },
  dot: { height: 6, borderRadius: 3, backgroundColor: "#fff" },
});
