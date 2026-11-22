import { BRAND } from "@/lib/theme";
import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { clearImageUrl } from "@/lib/image-quality";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { useAppContent } from "@/lib/app-content";
import { createLaunchAdGate, type ContentItem } from "@/lib/app-content-contract";

// Shown once per app launch, right after the intro video, when the dashboard has ads.
const launchGate = createLaunchAdGate();

export function LaunchAds({ videoDone }: { videoDone: boolean }) {
  const router = useRouter();
  const ads = useAppContent("launch_ad").filter((a) => a.image);
  const [index, setIndex] = useState<number | null>(null);
  const [openingAds, setOpeningAds] = useState<ContentItem[]>([]);

  useEffect(() => {
    if (launchGate.claim(videoDone, ads.length)) {
      setOpeningAds(ads);
      setIndex(0);
    }
  }, [videoDone, ads]);

  if (index === null || !openingAds[index]) return null;
  const ad = openingAds[index];
  const next = () => setIndex(index + 1 < openingAds.length ? index + 1 : null);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => setIndex(null)}>
      <View style={styles.backdrop}>
        <Pressable
          style={styles.card}
          onPress={() => {
            if (ad.storeId) { setIndex(null); router.push(`/store/${ad.storeId}`); }
            else next();
          }}
          accessibilityRole="button"
          accessibilityLabel={ad.title || "إعلان"}
        >
          <Image source={{ uri: clearImageUrl(ad.image as string) }} style={StyleSheet.absoluteFill} contentFit="contain" allowDownscaling={false} decodeFormat="argb" transition={150} onError={next} />
        </Pressable>
        <Pressable onPress={next} style={styles.close} hitSlop={12} accessibilityRole="button" accessibilityLabel="إغلاق">
          <MaterialCommunityIcons name="close" size={22} color="#111827" />
        </Pressable>
        {openingAds.length > 1 && (
          <View style={styles.dots}>
            {openingAds.map((a, i) => <View key={a.id} style={[styles.dot, { opacity: i === index ? 1 : 0.4, width: i === index ? 20 : 6 }]} />)}
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.85)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 420, aspectRatio: 9 / 16, borderRadius: 24, overflow: "hidden", backgroundColor: BRAND },
  close: { position: "absolute", top: 48, end: 24, backgroundColor: "#fff", borderRadius: 999, padding: 8 },
  dots: { position: "absolute", bottom: 32, flexDirection: "row", gap: 6 },
  dot: { height: 6, borderRadius: 3, backgroundColor: "#fff" },
});
