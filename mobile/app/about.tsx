import { Image, StyleSheet, View } from "react-native";
import { BrandAppbar } from "@/components/BrandAppbar";
import { Appbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, BRAND } from "@/lib/theme";
import { dirIcon } from "@/lib/direction";

const LOGO = require("../assets/logo-tight.webp");
/** The installed build's version, so About never shows a stale hard-coded number. */
const APP_VERSION = Constants.expoConfig?.version ?? "";

export default function About() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = usePrefs();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["bottom"]}>
      <BrandAppbar>
        <Appbar.Action icon={dirIcon("arrow-right")} accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))}
        />
        <Appbar.Content title={t("عن التطبيق", "About AHO")} />
      </BrandAppbar>

      <View style={styles.body}>
        <View style={[styles.logoBox, { backgroundColor: theme.colors.surface }]}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
        </View>

        <Text style={[styles.name, { color: BRAND }]}>AHO</Text>
        <Text style={[styles.fullName, { color: ACCENT }]}>All Home Orders</Text>
        <Text style={[styles.slogan, { color: theme.colors.onSurfaceVariant }]}>
          {t("دايما جمبك.. دايما في خدمتك", "Always by your side, always at your service")}
        </Text>
      </View>

      {!!APP_VERSION && (
        <Text style={[styles.version, { color: theme.colors.onSurfaceVariant }]}>
          {t("الإصدار", "Version")} {APP_VERSION}
        </Text>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  logoBox: {
    width: 132,
    height: 132,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  logo: { width: 132, height: 132 },
  name: { marginTop: 24, fontSize: 34, fontWeight: "900", letterSpacing: 2 },
  fullName: { marginTop: 4, fontSize: 17, fontWeight: "800" },
  slogan: { marginTop: 10, fontSize: 14, fontWeight: "600", letterSpacing: 0.5 },
  version: { textAlign: "center", fontSize: 12, paddingBottom: 24 },
});
