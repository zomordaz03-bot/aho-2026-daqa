import { View, Text } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { api } from "@/lib/api";
import { meQuery } from "@/lib/queries";
import { MaterialCommunityIcons } from "@/components/Icon";
import { BRAND } from "@/lib/brand-colors";
import { CheckoutVerificationDialog } from "./CheckoutVerificationDialog";
import { PROFILE_VERIFICATION_COPY as copy } from "../../../shared/checkout-verification";
import { usePhoneVerificationStatus, useProfileVerification } from "../../../shared/use-profile-verification";

export function ProfilePhoneVerification({ account, phone, onVerified }: { account: string; phone: string; onVerified: () => void }) {
  const { colors } = useTheme();
  const { status, flow, state, begin } = useProfileVerification(api, account, phone, onVerified);
  return <View style={{ marginHorizontal: 16, marginTop: 12, padding: 16, gap: 12, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surface, borderRadius: 16 }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <MaterialCommunityIcons name={state === "verified" ? "shield-check-outline" : "shield-account-outline"} size={24} color={BRAND} />
      <Text style={{ flex: 1, fontWeight: "700", fontSize: 16, color: colors.onSurface, textAlign: "left" }}>{state === "verified" ? copy.verified : copy.title}</Text>
    </View>
    {state !== "verified" && <>
      <Text style={{ color: colors.onSurfaceVariant, textAlign: "left", lineHeight: 22 }}>{copy.description}</Text>
      {state === "required" && <Text style={{ color: colors.onSurface, fontWeight: "700", textAlign: "left" }}>{copy.required}</Text>}
      {status.isPending && <Text style={{ color: colors.onSurfaceVariant }}>{copy.loading}</Text>}
      {status.isError && <Text accessibilityRole="alert" style={{ color: colors.error }}>{copy.retry}</Text>}
      <Button mode="contained" onPress={begin}>{copy.action}</Button>
    </>}
    <CheckoutVerificationDialog flow={flow} context="profile" />
  </View>;
}

export function PhoneVerificationHint() {
  const me = useQuery(meQuery());
  const { colors } = useTheme();
  const router = useRouter();
  const { state } = usePhoneVerificationStatus(api, me.data?._id || me.data?.id || me.data?.email || "", me.data?.phone || "");
  if (state !== "required") return null;
  return <View style={{ margin: 16, padding: 14, gap: 8, backgroundColor: colors.surface, borderColor: colors.outlineVariant, borderWidth: 1, borderRadius: 16 }}>
    <Text style={{ color: colors.onSurface, textAlign: "left", lineHeight: 22 }}>{copy.hint}</Text>
    <Button mode="outlined" onPress={() => router.push("/(tabs)/profile")}>{copy.action}</Button>
  </View>;
}