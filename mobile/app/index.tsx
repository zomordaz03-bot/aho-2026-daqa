import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { Redirect } from "expo-router";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { auth } from "@/lib/api";
import { KEYS, storage } from "@/lib/storage";
import { ACCENT, BRAND } from "@/lib/theme";

/** Animated splash — brand reveal, then routes to onboarding / login / home. */
export default function Splash() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), 1100);
    return () => clearTimeout(timer);
  }, []);

  if (done) {
    const onboarded = storage.getBoolean(KEYS.onboarded);
    if (!onboarded) return <Redirect href="/onboarding" />;
    if (!auth.isAuthenticated) return <Redirect href="/(auth)/login" />;
    return <Redirect href="/(tabs)/home" />;
  }

  return (
    <View style={styles.root}>
      <Animated.View entering={ZoomIn.duration(500)} style={styles.badge}>
        <Text variant="displaySmall" style={styles.logo}>
          AHO
        </Text>
      </Animated.View>
      <Animated.Text entering={FadeInDown.delay(220).duration(420)} style={styles.slogan}>
        All Home Orders
      </Animated.Text>
      <Animated.View entering={FadeIn.delay(500)} style={styles.dots}>
        {[0, 1, 2].map((i) => (
          <Animated.View key={i} entering={FadeIn.delay(600 + i * 120)} style={styles.dot} />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BRAND,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  badge: {
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  logo: { color: "#fff", fontWeight: "900", letterSpacing: 6 },
  slogan: { color: ACCENT, fontWeight: "700", letterSpacing: 2 },
  dots: { flexDirection: "row", gap: 8, marginTop: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.7)" },
});
