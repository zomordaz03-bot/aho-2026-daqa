import { useState } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { Button, Text } from "react-native-paper";
import { AppImage } from "@/components/AppImage";
import { useRouter } from "expo-router";
import { usePrefs } from "@/lib/prefs";
import { SafeAreaView } from "react-native-safe-area-context";
import { KEYS, storage } from "@/lib/storage";
import { ACCENT, BRAND } from "@/lib/theme";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    title: { ar: "أول تطبيق توصيل في الدقهلية", en: "Dakahlia's first delivery app" },
    body: {
      ar: "من المنصورة لطلخا لميت غمر — AHO بيوصلك أي حاجة من أقرب مكان ليك.",
      en: "From Mansoura to Talkha to Mit Ghamr — AHO brings you anything from the nearest spot.",
    },
    image:
      "https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=1000&q=70",
  },
  {
    title: { ar: "مطاعم وسوبر ماركت وصيدليات", en: "Restaurants, groceries & pharmacies" },
    body: {
      ar: "كل اللي محتاجه في مكان واحد، بأسعار المحل وبدون لفّ.",
      en: "Everything you need in one place, at in-store prices.",
    },
    image:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1000&q=70",
  },
  {
    title: { ar: "تابع طلبك لحظة بلحظة", en: "Track your order live" },
    body: {
      ar: "من لحظة التأكيد لحد ما الكابتن يوصل باب البيت.",
      en: "From confirmation until the captain knocks on your door.",
    },
    image:
      "https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=1000&q=70",
  },
];

export default function Onboarding() {
  const router = useRouter();
  const { t } = usePrefs();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];

  const finish = () => {
    storage.set(KEYS.onboarded, true);
    router.replace("/(auth)/login");
  };

  const next = () => {
    if (index < SLIDES.length - 1) setIndex(index + 1);
    else finish();
  };

  return (
    <View style={styles.root}>
      <AppImage uri={slide.image} style={StyleSheet.absoluteFill} priority="high" decorative />
      <View style={styles.scrim} />
      <SafeAreaView style={styles.safe}>
        <Animated.View entering={FadeIn} style={styles.top}>
          <Text variant="displaySmall" style={styles.logo}>
            AHO
          </Text>
          <Text style={styles.slogan}>All Home Order</Text>
        </Animated.View>

        <Animated.View key={index} entering={FadeInDown.duration(350)} style={styles.bottom}>
          <Text variant="headlineSmall" style={styles.title}>
            {t(slide.title.ar, slide.title.en)}
          </Text>
          <Text style={styles.body}>{t(slide.body.ar, slide.body.en)}</Text>

          <View style={styles.dots}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={[styles.dot, i === index && { backgroundColor: ACCENT, width: 22 }]}
              />
            ))}
          </View>

          <Button mode="contained" buttonColor={ACCENT} textColor="#1F1300" onPress={next}>
            {index === SLIDES.length - 1 ? t("يلا نبدأ", "Get started") : t("التالي", "Next")}
          </Button>
          <Button textColor="#fff" onPress={finish}>
            {t("تخطي", "Skip")}
          </Button>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BRAND },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(11,26,66,0.72)" },
  safe: { flex: 1, justifyContent: "space-between", padding: 24 },
  top: { alignItems: "center", marginTop: 32 },
  logo: { color: "#fff", fontWeight: "900", letterSpacing: 4 },
  slogan: { color: ACCENT, fontWeight: "700", letterSpacing: 2 },
  bottom: { gap: 10, width: Math.min(width - 48, 520), alignSelf: "center" },
  title: { color: "#fff", fontWeight: "800", textAlign: "center" },
  body: { color: "rgba(255,255,255,0.86)", textAlign: "center", lineHeight: 22 },
  dots: { flexDirection: "row", gap: 6, justifyContent: "center", marginVertical: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.45)" },
});
