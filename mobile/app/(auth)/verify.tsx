import { useEffect } from "react";
import { View } from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { useRouter } from "expo-router";
import { BRAND } from "@/lib/theme";

/**
 * OTP verification is disabled until the SMS provider is live.
 * Kept as a redirect so old navigation targets don't crash.
 */
export default function Verify() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/(auth)/login");
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: BRAND, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color="#fff" />
    </View>
  );
}
