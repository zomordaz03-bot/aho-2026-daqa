import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { passwordLogin } from "@/lib/password-login";
import { ACCENT, BRAND, BRAND_ON } from "@/lib/theme";
import { takePushRoute } from "@/lib/deep-links";
import { EMAIL_RE, clearPendingAuth } from "@/lib/otp";
import { C, ErrorText, Field, LinkText, PrimaryButton } from "@/components/AuthUI";
import { AhoLogo } from "@/components/AhoLogo";
import { BackButton } from "@/components/BackButton";
import { Button } from "react-native-paper";

/** Same flow as the website: email + password, without a login OTP. */
export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { redirect, expired } = useLocalSearchParams<{ redirect?: string; expired?: string }>();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(expired ? "الجلسة انتهت — سجّل دخولك تاني عشان تكمل." : null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    const cleaned = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleaned)) return setError("البريد الإلكتروني غير صحيح. مثال: name@example.com");
    if (password.length < 6) return setError("كلمة المرور لازم تكون 6 حروف أو أرقام على الأقل");
    setLoading(true);
    try {
      await passwordLogin(cleaned, password);
      clearPendingAuth();
      await qc.invalidateQueries();
      const target = redirect ?? takePushRoute()?.path;
      router.replace("/(tabs)/home");
      if (target && !target.startsWith("/(tabs)/home")) router.push(target as never);
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "تعذر تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.card }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={[styles.hero, { paddingTop: insets.top + 58 }]}>
            <View style={[styles.backBtn, { top: insets.top + 8 }]}>
              <BackButton color={BRAND_ON} />
            </View>
            <View style={styles.brandRow}>
              <View style={styles.logo}>
                <AhoLogo size={70} />
              </View>
              <View>
                <Text style={styles.title}>AHO</Text>
                <Text style={styles.slogan}>ALL HOME ORDERS</Text>
              </View>
            </View>
            <Text style={styles.sloganAr}>دايما جمبك.. دايما في خدمتك</Text>
            <View style={styles.brandLine} />
          </View>
          <View style={[styles.body, { paddingBottom: 16 + insets.bottom }]}>
              <Text style={styles.h2}>تسجيل الدخول</Text>
              <Text style={styles.sub}>ادخل بريدك وكلمة المرور</Text>
              <Field label="البريد الإلكتروني" icon="email-outline" value={email} onChange={setEmail} placeholder="name@example.com" keyboard="email-address" ltr />
              <Field label="كلمة المرور" icon="lock-outline" value={password} onChange={setPassword} placeholder="••••••••" secure ltr />
              {error && <ErrorText>{error}</ErrorText>}
              <PrimaryButton title={loading ? "جارٍ الدخول..." : "تسجيل الدخول"} onPress={submit} loading={loading} />
              <LinkText title="نسيت كلمة المرور؟" onPress={() => router.push("/(auth)/forgot-password")} color={C.muted} />
              <View style={styles.registerSection}>
                <Text style={styles.registerPrompt}>معندكش حساب؟</Text>
                <Button mode="outlined" textColor={BRAND} onPress={() => router.push("/(auth)/register")} style={styles.registerButton} contentStyle={styles.registerContent} labelStyle={styles.registerLabel}>
                  إنشاء حساب جديد
                </Button>
              </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  backBtn: { position: "absolute", end: 8, zIndex: 2 },
  hero: { backgroundColor: BRAND, paddingBottom: 32, paddingHorizontal: 24, alignItems: "center", gap: 20 },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20 },
  logo: { backgroundColor: C.card, padding: 8, borderRadius: 8 },
  title: { color: BRAND_ON, fontSize: 40, fontWeight: "900", letterSpacing: 0 },
  slogan: { color: BRAND_ON, fontSize: 11, fontWeight: "600", letterSpacing: 0 },
  sloganAr: { color: BRAND_ON, fontSize: 16, lineHeight: 26, textAlign: "center", fontWeight: "600" },
  brandLine: { width: 40, height: 3, backgroundColor: ACCENT },
  body: { paddingTop: 32, paddingHorizontal: 28, width: "100%", maxWidth: 480, alignSelf: "center" },
  h2: { fontSize: 26, fontWeight: "800", color: C.text, textAlign: "right", marginBottom: 8 },
  sub: { fontSize: 14, color: C.muted, textAlign: "right", marginBottom: 26, lineHeight: 22 },
  registerSection: { borderTopWidth: 1, borderTopColor: C.border, marginTop: 20, paddingTop: 22, gap: 14 },
  registerPrompt: { color: C.muted, fontSize: 14, textAlign: "center", lineHeight: 22 },
  registerButton: { borderColor: C.border, borderRadius: 8 },
  registerContent: { minHeight: 50 },
  registerLabel: { fontSize: 15, fontWeight: "700", letterSpacing: 0 },
});
