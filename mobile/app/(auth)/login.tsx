import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, api, auth, type AuthTokens } from "@/lib/api";
import { BRAND } from "@/lib/theme";
import { takePushRoute } from "@/lib/deep-links";
import { EMAIL_RE, REVIEW_ACCOUNTS, extractTokens, isEmailVerified, sendOtp, setPendingAuth } from "@/lib/otp";
import { C, Card, ErrorText, Field, LinkText, LogoBox, PrimaryButton } from "@/components/AuthUI";
import { MaterialCommunityIcons } from "@/components/Icon";

/** Same flow as the website: email + password, then a 6-digit code by email. */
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
      const res = await api<AuthTokens>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: cleaned, password, client: "mobile" }),
      });
      const tokens = extractTokens(res);
      if (!tokens) throw new Error("السيرفر مرجّعش بيانات الدخول — حاول تاني");
      // OTP (email code) only the first time — later logins go straight in.
      if (REVIEW_ACCOUNTS.includes(cleaned) || isEmailVerified(cleaned)) {
        auth.set(tokens);
        await qc.invalidateQueries();
        const target = redirect ?? takePushRoute()?.path;
        router.replace("/(tabs)/home");
        if (target && !target.startsWith("/(tabs)/home")) router.push(target as never);
        return;
      }
      await sendOtp(cleaned, "login");
      setPendingAuth({ email: cleaned, purpose: "login", tokens, redirect });
      router.replace({ pathname: "/(auth)/verify", params: { email: cleaned } });
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "تعذر تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
            {router.canGoBack() && (
              <Pressable
                onPress={() => router.back()}
                style={styles.backBtn}
                accessibilityLabel="رجوع"
                hitSlop={12}
              >
                <MaterialCommunityIcons name="arrow-right" size={24} color="#fff" />
              </Pressable>
            )}
            <LogoBox size={64} />
            <Text style={styles.title}>AHO</Text>
            <Text style={styles.slogan}>ALL HOME ORDERS</Text>
            <Text style={styles.tag}>اطلب كل احتياجات بيتك من مكان واحد — بسرعة، أمان، وثقة.</Text>
          </View>
          <View style={[styles.body, { paddingBottom: 16 + insets.bottom }]}>
            <Card>
              <Text style={styles.h2}>تسجيل الدخول</Text>
              <Text style={styles.sub}>ادخل بريدك وكلمة المرور — كود التحقق على بريدك أول مرة بس</Text>
              <Field label="البريد الإلكتروني" icon="email-outline" value={email} onChange={setEmail} placeholder="name@example.com" keyboard="email-address" ltr />
              <Field label="كلمة المرور" icon="lock-outline" value={password} onChange={setPassword} placeholder="••••••••" secure ltr />
              {error && <ErrorText>{error}</ErrorText>}
              <PrimaryButton title={loading ? "جارٍ الدخول..." : "تسجيل الدخول"} onPress={submit} loading={loading} />
              <LinkText title="نسيت كلمة المرور؟" onPress={() => router.push("/(auth)/forgot-password")} color={C.muted} />
              <View style={styles.row}>
                <Text style={{ color: C.muted }}>معندكش حساب؟ </Text>
                <LinkText title="إنشاء حساب جديد" onPress={() => router.push("/(auth)/register")} />
              </View>
              <LinkText title="تصفّح من غير تسجيل" onPress={() => router.replace("/(tabs)/home")} color={C.muted} />
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  backBtn: { position: "absolute", top: 56, right: 16, zIndex: 2, padding: 8 },
  hero: { backgroundColor: BRAND, paddingTop: 48, paddingBottom: 56, paddingHorizontal: 24, alignItems: "center", gap: 4 },
  title: { color: "#fff", fontSize: 30, fontWeight: "900", marginTop: 8 },
  slogan: { color: "#fff", fontSize: 11, fontWeight: "700", letterSpacing: 3 },
  tag: { color: "rgba(255,255,255,0.9)", fontSize: 13, textAlign: "center", marginTop: 4, maxWidth: 300 },
  body: { marginTop: -40, paddingHorizontal: 20, paddingBottom: 32, width: "100%", maxWidth: 480, alignSelf: "center" },
  h2: { fontSize: 18, fontWeight: "800", color: C.text, textAlign: "right", marginBottom: 4 },
  sub: { fontSize: 13, color: C.muted, textAlign: "right", marginBottom: 18, lineHeight: 20 },
  row: { flexDirection: "row-reverse", justifyContent: "center", alignItems: "center" },
});
