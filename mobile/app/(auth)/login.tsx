import { useEffect, useMemo, useState } from "react";
import {
  Image,
  Keyboard,
  Pressable,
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
import { ACCENT, BRAND_ON } from "@/lib/theme";
import { loginLayout } from "@/lib/auth-layout";
import { takePushRoute } from "@/lib/deep-links";
import { EMAIL_RE, clearPendingAuth } from "@/lib/otp";
import { CourierPass, FX, FloatingIcon, FxBackdrop, GlassField, GlowButton, LogoOrbit } from "@/components/LoginFx";
import { AhoLogo } from "@/components/AhoLogo";
import { BackButton } from "@/components/BackButton";

/** Same flow as the website: email + password, without a login OTP. */
export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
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
    <View style={{ flex: 1, backgroundColor: FX.bg }}>
      <StatusBar style="light" />
      <FxBackdrop />
      {!typing && (
        <>
          <FloatingIcon source={require("../../assets/categories/restaurants-3d.webp")} style={{ top: insets.top + 70, start: -6 }} />
          <FloatingIcon source={require("../../assets/categories/market-3d.webp")} style={{ top: insets.top + 150, end: -8 }} delay={700} size={48} />
          <FloatingIcon source={require("../../assets/categories/cafe-3d.webp")} style={{ top: insets.top + layout.heroHeight + 40, end: -12 }} delay={1400} size={44} />
          <CourierPass source={require("../../assets/delivery-rider.png")} width={width} />
        </>
      )}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.screen, { paddingTop: insets.top }]}>
          <View style={[styles.hero, { height: layout.heroHeight, gap: layout.heroGap }]}>
            <View style={styles.backBtn}>
              <BackButton color={BRAND_ON} />
            </View>
            {typing ? (
              <View style={styles.slimLogo}>
                <AhoLogo size={layout.logoSize + 6} />
              </View>
            ) : (
              <LogoOrbit width={Math.min(width * 0.62, layout.logoSize * 3.4)}>
                <Image source={require("../../assets/logo-tight.png")} resizeMode="cover" accessibilityLabel="AHO — All Home Orders" style={{ width: "100%", height: "180%" }} />
              </LogoOrbit>
            )}
            {layout.slogan && (
              <View style={{ alignItems: "center", gap: 8 }}>
                <Text style={styles.sloganAr}>دايما جمبك.. دايما في خدمتك</Text>
                <View style={styles.brandLine} />
              </View>
            )}
          </View>

          <View style={[styles.body, { paddingTop: layout.bodyPad, paddingBottom: 16 + insets.bottom }]}>
            <Text style={styles.h2}>تسجيل الدخول</Text>
            <Text style={[styles.sub, { marginBottom: layout.subGap }]}>ادخل بريدك وكلمة المرور</Text>
            <GlassField label="البريد الإلكتروني" icon="email-outline" value={email} onChange={setEmail} placeholder="name@example.com" keyboard="email-address" compact={typing} />
            <GlassField label="كلمة المرور" icon="lock-outline" value={password} onChange={setPassword} placeholder="••••••••" secure compact={typing} />
            {error && <Text style={styles.error}>{error}</Text>}
            <GlowButton title={loading ? "جارٍ الدخول..." : "تسجيل الدخول"} onPress={submit} loading={loading} />
            <Pressable onPress={() => router.push("/(auth)/forgot-password")} hitSlop={8} style={{ paddingVertical: 10, alignItems: "center" }}>
              <Text style={styles.forgot}>نسيت كلمة المرور؟</Text>
            </Pressable>
            {layout.showRegister && (
              <View
                style={[
                  styles.registerSection,
                  { marginTop: layout.registerTop, paddingTop: layout.registerPad, gap: layout.registerGap },
                ]}
              >
                <Text style={styles.registerPrompt}>معندكش حساب؟</Text>
                <Pressable
                  onPress={() => router.push("/(auth)/register")}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.registerButton, pressed && { backgroundColor: "rgba(255,255,255,0.12)" }]}
                >
                  <Text style={styles.registerLabel}>إنشاء حساب جديد</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: "column" },
  backBtn: { position: "absolute", end: 8, top: 8, zIndex: 2 },
  hero: { paddingHorizontal: 24, alignItems: "center", justifyContent: "center" },
  slimLogo: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 2 },
  sloganAr: { color: FX.text, fontSize: 17, lineHeight: 28, textAlign: "center", fontWeight: "700" },
  brandLine: { width: 120, height: 2, borderRadius: 1, backgroundColor: ACCENT, shadowColor: ACCENT, shadowOpacity: 1, shadowRadius: 8, elevation: 4 },
  body: { flex: 1, justifyContent: "center", paddingHorizontal: 28, width: "100%", maxWidth: 480, alignSelf: "center" },
  h2: { fontSize: 26, fontWeight: "800", color: FX.text, textAlign: "center", marginBottom: 6 },
  sub: { fontSize: 15, color: FX.soft, textAlign: "center", lineHeight: 22 },
  error: { color: FX.danger, fontWeight: "700", textAlign: "center", marginTop: 2, marginBottom: 4 },
  forgot: { color: FX.soft, fontWeight: "700", fontSize: 14 },
  registerSection: { borderTopWidth: 1, borderTopColor: FX.line },
  registerPrompt: { color: FX.muted, fontSize: 14, textAlign: "center", lineHeight: 22 },
  registerButton: { minHeight: 50, borderRadius: 25, borderWidth: 1.5, borderColor: "rgba(120,170,255,0.8)", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.04)" },
  registerLabel: { color: FX.text, fontSize: 15, fontWeight: "700" },
});
