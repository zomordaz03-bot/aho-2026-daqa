import { useState } from "react";
import { BrandAppbar } from "@/components/BrandAppbar";
import { ActivityIndicator, View } from "react-native";
import { Appbar } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { WebView } from "react-native-webview";
import { OFFICIAL_SITE } from "@/lib/legal";
import { BRAND } from "@/lib/theme";

/** In-app reader for official AHO pages (legal/support) — customers never leave the app. */
export default function InAppWeb() {
  const router = useRouter();
  const { url, title } = useLocalSearchParams<{ url?: string; title?: string }>();
  const [loading, setLoading] = useState(true);
  // Only official AHO pages may open here.
  const safe = typeof url === "string" && url.startsWith(OFFICIAL_SITE) ? url : OFFICIAL_SITE;
  return (
    <SafeAreaView style={{ flex: 1 }} edges={[]}>
      <BrandAppbar>
        <Appbar.Action icon="arrow-right" accessibilityLabel="رجوع" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))} />
        <Appbar.Content title={title || "AHO"} />
      </BrandAppbar>
      <View style={{ flex: 1 }}>
        <WebView source={{ uri: safe }} onLoadEnd={() => setLoading(false)} setSupportMultipleWindows={false} />
        {loading && (
          <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color={BRAND} size="large" />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
