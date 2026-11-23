import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { useQueryClient } from "@tanstack/react-query";
import { auth } from "@/lib/api";
import { BRAND } from "@/lib/theme";
import { takePushRoute } from "@/lib/deep-links";
import { clearPendingAuth, extractTokens, getPendingAuth, sendOtp, verifyOtp } from "@/lib/otp";
import { C, Card, ErrorText, LinkText, LogoBox, PrimaryButton } from "@/components/AuthUI";

export default function Verify() {
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ email?: string }>();
  const pending = getPendingAuth();
  const email = pending?.email ?? params.email ?? "";
  const validRegistration = pending?.purpose === "register" && Boolean(pending.email);
  const purpose = "register";
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!validRegistration) router.replace("/(auth)/login");
  }, [validRegistration, router]);

  const submit = async () => {
    if (!validRegistration) return;
    setError(null);
    setInfo(null);
    if (!/^\d{6}$/.test(code)) return setError("اكتب الكود المكوّن من 6 أرقام");
    setLoading(true);
    try {
      await verifyOtp(email, code, purpose);
      const tokens = extractTokens(pending?.tokens);
      if (!tokens) {
        // The session from the password step was lost — ask for the password again
        // instead of entering the app with no session.
        clearPendingAuth();
        setError("الكود صحيح ✓ — سجّل دخولك بكلمة المرور مرة كمان عشان نكمل.");
        setTimeout(() => router.replace("/(auth)/login"), 1500);
        return;
      }
      auth.set(tokens, email.trim().toLowerCase());
      const target = pending?.redirect ?? takePushRoute()?.path;
      clearPendingAuth();
      await qc.invalidateQueries();
      router.replace("/(tabs)/home");
      if (target && !target.startsWith("/(tabs)/home")) router.push(target as never);
    } catch (e) {
      setError(e instanceof Error ? e.message : "الكود غير صحيح");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!validRegistration) return;
    setError(null);
    setInfo(null);
    setResending(true);
    try {
      await sendOtp(email, purpose);
      setInfo("بعتنا كود جديد على بريدك");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر إرسال الكود");
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      <View style={{ alignItems: "flex-start", paddingHorizontal: 8 }}><BackButton /></View>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: "center", marginBottom: 24 }}><LogoBox size={44} /></View>
        <Card>
          <View style={styles.iconBox}><MaterialCommunityIcons name="email-check-outline" size={26} color={BRAND} /></View>
          <Text style={styles.h1}>تأكيد البريد الإلكتروني</Text>
          <Text style={styles.sub}>بعتنا كود من 6 أرقام على {email}</Text>
          <TextInput
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            placeholder="______"
            placeholderTextColor="#94A3B8"
            editable={!loading}
            style={styles.code}
          />
          {error && <ErrorText>{error}</ErrorText>}
          {info && <Text style={{ color: BRAND, textAlign: "center", fontWeight: "600" }}>{info}</Text>}
          <PrimaryButton title={loading ? "جارٍ التأكيد..." : "تأكيد"} onPress={submit} loading={loading} disabled={code.length !== 6} />
          <LinkText title={resending ? "جارٍ الإرسال..." : "إعادة إرسال الكود"} onPress={resend} />
          <LinkText title="تغيير البريد" onPress={() => router.replace("/(auth)/login")} color={C.muted} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 32, width: "100%", maxWidth: 480, alignSelf: "center" },
  iconBox: { alignSelf: "center", backgroundColor: "#EEF2FF", borderRadius: 16, padding: 12, marginBottom: 10 },
  h1: { fontSize: 18, fontWeight: "800", color: C.text, textAlign: "center" },
  sub: { fontSize: 13, color: C.muted, textAlign: "center", marginTop: 6 },
  code: {
    marginTop: 22, marginBottom: 8, height: 56, borderRadius: 14, borderWidth: 1, borderColor: C.border,
    backgroundColor: C.input, textAlign: "center", fontSize: 24, fontWeight: "800", letterSpacing: 10, color: C.text,
  },
});
