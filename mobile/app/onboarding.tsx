import { useMemo, useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { AppImage } from "@/components/AppImage";
import { auth } from "@/lib/api";
import { KEYS, storage } from "@/lib/storage";
import { ONBOARDING_SLIDES } from "@/lib/promo";
import { BRAND } from "@/lib/theme";
import { BackButton } from "@/components/BackButton";
import { useTheme } from "react-native-paper";

/** Welcome story — same posters, dots and "التالي / تخطي" buttons as the website. */
export default function Onboarding() {
  const router = useRouter();
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const last = index === ONBOARDING_SLIDES.length - 1;
  const slide = ONBOARDING_SLIDES[index];
  const indexRef = useRef(0);
  indexRef.current = index;

  const finish = () => {
    storage.set(KEYS.onboarded, true);
    router.replace(auth.isAuthenticated ? "/(tabs)/home" : "/(auth)/login");
  };
  const next = () => {
    const current = indexRef.current;
    if (current === ONBOARDING_SLIDES.length - 1) finish();
    else setIndex(current + 1);
  };

  // Swipe between slides (RTL: swiping left goes back, right goes forward).
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderRelease: (_e, g) => {
          const i = indexRef.current;
          if (g.dx > 50 && i < ONBOARDING_SLIDES.length - 1) setIndex(i + 1);
          else if (g.dx < -50 && i > 0) setIndex(i - 1);
        },
      }),
    [],
  );

  return (
    <View style={styles.root} {...swipe.panHandlers}>
      {/* All posters mount at once (under the launch video), so they download in parallel and switching is instant. */}
      {ONBOARDING_SLIDES.map((s, i) => (
        <View key={s.id} style={[StyleSheet.absoluteFill, { opacity: i === index ? 1 : 0 }]} pointerEvents="none">
          <AppImage uri={s.image} style={StyleSheet.absoluteFill} contentFit="contain" priority="high" transition={150} accessibilityLabel={i === index ? slide.title : undefined} decorative={i !== index} />
        </View>
      ))}
      <View style={styles.shade} pointerEvents="none" />
      {/* Tapping anywhere on the welcome posters skips them, like the تخطي button. */}
      <Pressable onPress={finish} style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="تخطي شاشة الترحيب" />
      <SafeAreaView edges={["top"]} style={styles.back}>
        <BackButton color={colors.onPrimary} onPress={() => index > 0 ? setIndex(index - 1) : finish()} />
      </SafeAreaView>

      <SafeAreaView edges={["bottom"]} style={styles.bottom}>
        <View style={styles.dots}>
          {ONBOARDING_SLIDES.map((s, i) => (
            <Pressable key={s.id} onPress={() => setIndex(i)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`الشريحة ${i + 1}`}>
              <View style={[styles.dot, i === index && styles.dotActive]} />
            </Pressable>
          ))}
        </View>

        <View style={styles.actions}>
          <Pressable onPress={next} style={styles.primary} accessibilityRole="button">
            <Text style={styles.primaryText}>{last ? "إبدأ الآن" : "التالي"}</Text>
          </Pressable>
          <Pressable onPress={finish} style={styles.skip} accessibilityRole="button" accessibilityLabel="تخطي">
            <Text style={styles.skipText}>تخطي</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BRAND },
  shade: { position: "absolute", left: 0, right: 0, bottom: 0, height: "40%", backgroundColor: "rgba(0,0,0,0.35)" },
  back: { position: "absolute", top: 0, start: 8, zIndex: 50, elevation: 12 },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingBottom: 24, zIndex: 50, elevation: 12 },
  dots: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginBottom: 32 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: "rgba(255,255,255,0.45)" },
  dotActive: { width: 32, backgroundColor: "#fff" },
  actions: { flexDirection: "row", alignItems: "center", gap: 12 },
  primary: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    backgroundColor: BRAND,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    elevation: 4,
  },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "900" },
  skip: {
    height: 56,
    paddingHorizontal: 28,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: { color: "#fff", fontSize: 14, fontWeight: "900" },
});
