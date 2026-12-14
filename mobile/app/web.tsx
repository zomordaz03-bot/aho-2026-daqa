import { useState } from "react";
import { BrandAppbar } from "@/components/BrandAppbar";
import { ActivityIndicator, View } from "react-native";
import { Appbar } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { WebView } from "react-native-webview";
import { OFFICIAL_SITE } from "@/lib/legal";
import { BRAND } from "@/lib/theme";
import { officialPageUrl } from "@/lib/native-security";
import { WEBVIEW_SECURITY } from "@/lib/webview-policy";
import { dirIcon } from "@/lib/direction";

/** In-app reader for official AHO pages (legal/support) — customers never leave the app. */
export default function InAppWeb() {
  const router = useRouter();
  const { url, title } = useLocalSearchParams<{ url?: string; title?: string }>();
  const [loading, setLoading] = useState(true);
  // Only official AHO pages may open here.
  const safe = officialPageUrl(url) && typeof url === "string" ? url : OFFICIAL_SITE;
  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
      <BrandAppbar>
        <Appbar.Action icon={dirIcon("arrow-right")} accessibilityLabel="رجوع" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))} />
        <Appbar.Content title={title || "AHO"} />
      </BrandAppbar>
      <View style={{ flex: 1 }}>
        <WebView {...WEBVIEW_SECURITY} source={{ uri: safe }} originWhitelist={["https://www.aho-eg.com", "https://aho-eg.com"]} onShouldStartLoadWithRequest={(request) => officialPageUrl(request.url)} onLoadEnd={() => setLoading(false)} setSupportMultipleWindows />
        {loading && (
          <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color={BRAND} size="large" />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
