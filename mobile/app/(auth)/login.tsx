import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { passwordLogin } from "@/lib/password-login";
import { ACCENT, BRAND } from "@/lib/theme";

/** Deep navy base for the futuristic login hero. */
const HERO_BG = "#020B2E";
import { takePushRoute } from "@/lib/deep-links";
import { EMAIL_RE, clearPendingAuth } from "@/lib/otp";
import { C, Card, ErrorText, Field, LinkText, LogoBox, PrimaryButton } from "@/components/AuthUI";
import { MaterialCommunityIcons } from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { useTheme } from "react-native-paper";

/** Same flow as the website: email + password, without a login OTP. */
export default function Login() {
  const router = useRouter();
  const { colors } = useTheme();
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
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
            <View style={[styles.backBtn, { top: insets.top + 8 }]}>
              <BackButton color={colors.onPrimary} />
            </View>
            {/* Futuristic backdrop: tech grid, orbit rings and glows */}
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {[0, 1, 2, 3, 4, 5].map((i) => <View key={`h${i}`} style={[styles.gridH, { top: `${i * 18}%` }]} />)}
              {[0, 1, 2, 3, 4, 5].map((i) => <View key={`v${i}`} style={[styles.gridV, { left: `${i * 20}%` }]} />)}
              <View style={styles.glowBlue} />
              <View style={styles.glowGold} />
            </View>
            <View style={styles.orbitOuter}>
              <View style={styles.orbitInner}>
                <LogoBox size={64} />
              </View>
              <View style={styles.orbitDot} />
            </View>
            <Text style={styles.title}>AHO</Text>
            <Text style={styles.slogan}>ALL HOME ORDERS</Text>
            <View style={styles.sloganPill}>
              <View style={styles.pulse} />
              <Text style={styles.sloganAr}>دايما جمبك.. دايما في خدمتك</Text>
            </View>
            <Text style={styles.tag}>اطلب كل احتياجات بيتك من مكان واحد — بسرعة، أمان، وثقة.</Text>
            <View style={styles.scanLine} />
          </View>
          <View style={[styles.body, { paddingBottom: 16 + insets.bottom }]}>
            <Card>
              <Text style={styles.h2}>تسجيل الدخول</Text>
              <Text style={styles.sub}>ادخل بريدك وكلمة المرور</Text>
              <Field label="البريد الإلكتروني" icon="email-outline" value={email} onChange={setEmail} placeholder="name@example.com" keyboard="email-address" ltr />
              <Field label="كلمة المرور" icon="lock-outline" value={password} onChange={setPassword} placeholder="••••••••" secure ltr />
              {error && <ErrorText>{error}</ErrorText>}
              <PrimaryButton title={loading ? "جارٍ الدخول..." : "تسجيل الدخول"} onPress={submit} loading={loading} />
              <LinkText title="نسيت كلمة المرور؟" onPress={() => router.push("/(auth)/forgot-password")} color={C.muted} />
              <View style={styles.row}>
                <Text style={{ color: C.muted }}>معندكش حساب؟ </Text>
                <LinkText title="إنشاء حساب جديد" onPress={() => router.push("/(auth)/register")} />
              </View>
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  backBtn: { position: "absolute", end: 8, zIndex: 2 },
  hero: { backgroundColor: HERO_BG, paddingTop: 48, paddingBottom: 64, paddingHorizontal: 24, alignItems: "center", gap: 4, overflow: "hidden" },
  gridH: { position: "absolute", left: 0, right: 0, height: 1, backgroundColor: "rgba(120,170,255,0.10)" },
  gridV: { position: "absolute", top: 0, bottom: 0, width: 1, backgroundColor: "rgba(120,170,255,0.10)" },
  glowBlue: { position: "absolute", width: 320, height: 320, borderRadius: 160, top: -120, alignSelf: "center", backgroundColor: BRAND, opacity: 0.55 },
  glowGold: { position: "absolute", width: 180, height: 180, borderRadius: 90, bottom: -110, right: -50, backgroundColor: ACCENT, opacity: 0.22 },
  orbitOuter: { width: 124, height: 124, borderRadius: 62, borderWidth: 1, borderColor: "rgba(140,190,255,0.45)", alignItems: "center", justifyContent: "center" },
  orbitInner: { width: 100, height: 100, borderRadius: 50, borderWidth: 1.5, borderColor: "rgba(255,149,0,0.55)", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,60,221,0.25)", shadowColor: "#4D8BFF", shadowOpacity: 0.9, shadowRadius: 20, elevation: 12 },
  orbitDot: { position: "absolute", top: 6, right: 18, width: 9, height: 9, borderRadius: 5, backgroundColor: ACCENT, shadowColor: ACCENT, shadowOpacity: 1, shadowRadius: 8, elevation: 6 },
  sloganPill: { flexDirection: "row-reverse", alignItems: "center", gap: 8, marginTop: 10, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,149,0,0.6)", backgroundColor: "rgba(255,149,0,0.10)" },
  pulse: { width: 7, height: 7, borderRadius: 4, backgroundColor: ACCENT },
  sloganAr: { color: ACCENT, fontSize: 14, fontWeight: "800" },
  scanLine: { position: "absolute", bottom: 40, left: "15%", right: "15%", height: 2, borderRadius: 1, backgroundColor: ACCENT, opacity: 0.7 },
  title: { color: "#fff", fontSize: 32, fontWeight: "900", marginTop: 10, letterSpacing: 6 },
  slogan: { color: "rgba(190,215,255,0.9)", fontSize: 11, fontWeight: "700", letterSpacing: 3 },
  tag: { color: "rgba(255,255,255,0.9)", fontSize: 13, textAlign: "center", marginTop: 4, maxWidth: 300 },
  body: { marginTop: -40, paddingHorizontal: 20, paddingBottom: 32, width: "100%", maxWidth: 480, alignSelf: "center" },
  h2: { fontSize: 18, fontWeight: "800", color: C.text, textAlign: "right", marginBottom: 4 },
  sub: { fontSize: 13, color: C.muted, textAlign: "right", marginBottom: 18, lineHeight: 20 },
  row: { flexDirection: "row-reverse", justifyContent: "center", alignItems: "center" },
});
