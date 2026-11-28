import { useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { passwordLogin } from "@/lib/password-login";
import { ACCENT, BRAND, BRAND_ON } from "@/lib/theme";
import { loginLayout } from "@/lib/auth-layout";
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
  const { height } = useWindowDimensions();
  const { redirect, expired } = useLocalSearchParams<{ redirect?: string; expired?: string }>();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(expired ? "الجلسة انتهت — سجّل دخولك تاني عشان تكمل." : null);
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);

  // The keyboard takes the bottom of the screen, so the hero steps back while
  // the customer is typing and comes back once the keyboard is gone.
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const layout = useMemo(
    () => loginLayout(height, insets.top, insets.bottom, typing),
    [height, insets.top, insets.bottom, typing],
  );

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
        <View style={styles.screen}>
          <View style={[styles.hero, { height: layout.heroHeight, gap: layout.heroGap }]}>
            <View style={styles.backBtn}>
              <BackButton color={BRAND_ON} />
            </View>
            <View style={styles.brandRow}>
              <View style={styles.logo}>
                <AhoLogo size={layout.logoSize} />
              </View>
              <View>
                <Text style={[styles.title, { fontSize: layout.titleSize }]}>AHO</Text>
                <Text style={styles.slogan}>ALL HOME ORDERS</Text>
              </View>
            </View>
            {layout.slogan && <Text style={styles.sloganAr}>دايما جمبك.. دايما في خدمتك</Text>}
            <View style={styles.brandLine} />
          </View>

          <View style={[styles.body, { paddingTop: layout.bodyPad, paddingBottom: 16 + insets.bottom }]}>
            <Text style={styles.h2}>تسجيل الدخول</Text>
            <Text style={[styles.sub, { marginBottom: layout.subGap }]}>ادخل بريدك وكلمة المرور</Text>
            <Field label="البريد الإلكتروني" icon="email-outline" value={email} onChange={setEmail} placeholder="name@example.com" keyboard="email-address" ltr />
            <Field label="كلمة المرور" icon="lock-outline" value={password} onChange={setPassword} placeholder="••••••••" secure ltr />
            {error && <ErrorText>{error}</ErrorText>}
            <PrimaryButton title={loading ? "جارٍ الدخول..." : "تسجيل الدخول"} onPress={submit} loading={loading} />
            <LinkText title="نسيت كلمة المرور؟" onPress={() => router.push("/(auth)/forgot-password")} color={C.muted} />
            {layout.showRegister && (
              <View
                style={[
                  styles.registerSection,
                  { marginTop: layout.registerTop, paddingTop: layout.registerPad, gap: layout.registerGap },
                ]}
              >
                <Text style={styles.registerPrompt}>معندكش حساب؟</Text>
                <Button
                  mode="outlined"
                  textColor={BRAND}
                  onPress={() => router.push("/(auth)/register")}
                  style={styles.registerButton}
                  contentStyle={styles.registerContent}
                  labelStyle={styles.registerLabel}
                >
                  إنشاء حساب جديد
                </Button>
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: "column", backgroundColor: C.card },
  backBtn: { position: "absolute", end: 8, top: 8, zIndex: 2 },
  hero: {
    backgroundColor: BRAND,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20 },
  logo: { backgroundColor: C.card, padding: 8, borderRadius: 8 },
  title: { color: BRAND_ON, fontSize: 40, fontWeight: "900", letterSpacing: 0 },
  slogan: { color: BRAND_ON, fontSize: 11, fontWeight: "600", letterSpacing: 0 },
  sloganAr: { color: BRAND_ON, fontSize: 16, lineHeight: 26, textAlign: "center", fontWeight: "600" },
  brandLine: { width: 40, height: 3, backgroundColor: ACCENT },
  body: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  h2: { fontSize: 26, fontWeight: "800", color: C.text, textAlign: "right", marginBottom: 8 },
  sub: { fontSize: 14, color: C.muted, textAlign: "right", marginBottom: 26, lineHeight: 22 },
  registerSection: { borderTopWidth: 1, borderTopColor: C.border, gap: 14 },
  registerPrompt: { color: C.muted, fontSize: 14, textAlign: "center", lineHeight: 22 },
  registerButton: { borderColor: C.border, borderRadius: 8 },
  registerContent: { minHeight: 50 },
  registerLabel: { fontSize: 15, fontWeight: "700", letterSpacing: 0 },
});
