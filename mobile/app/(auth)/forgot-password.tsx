import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, HelperText, IconButton, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, BRAND } from "@/lib/theme";
import { api } from "@/lib/api";
import { EMAIL_RE } from "@/lib/otp";

type Step = "email" | "sent";

const RESET_URL = "https://aho-2026-daqa.lovable.app/reset-password";

/** Forgot password: user enters email, server emails a link to set a new password on the website. */
export default function ForgotPassword() {
  const router = useRouter();
  const theme = useTheme();
  const { t } = usePrefs();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const value = email.trim().toLowerCase();
  const back = () => (router.canGoBack() ? router.back() : router.replace("/(auth)/login"));

  async function send() {
    if (!EMAIL_RE.test(value)) return setError(t("اكتب البريد اللي سجّلت بيه", "Enter your registered email"));
    setBusy(true);
    setError(null);
    try {
      await api("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: value, resetUrl: RESET_URL }),
        retry: false,
      });
      setStep("sent");
    } catch (e) {
      const err = e as { message?: string; status?: number };
      setError(
        err.status === 404
          ? t("الخدمة دي بتتفعّل على السيرفر حاليًا — حاول بعد شوية.", "Coming soon — please try later.")
          : err.message || t("حصلت مشكلة، حاول تاني", "Something went wrong"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BRAND }}>
      <View style={styles.top}>
        <IconButton icon="arrow-right" iconColor="#fff" size={26} onPress={back} accessibilityLabel={t("رجوع", "Back")} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text variant="displaySmall" style={styles.logo}>AHO</Text>
            <Text style={styles.slogan}>All Home Orders</Text>
          </View>

          <Animated.View entering={FadeInUp.duration(320)} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            {step === "email" ? (
              <>
                <Text variant="titleLarge" style={styles.title}>{t("نسيت كلمة المرور؟", "Forgot your password?")}</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t("اكتب البريد اللي سجّلت بيه، وهنبعتلك لينك تكتب منه الباسورد الجديد.", "Enter your email and we'll send you a link to set a new password.")}
                </Text>
                <TextInput mode="outlined" label={t("البريد الإلكتروني", "Email")} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                <Button mode="contained" buttonColor={ACCENT} textColor="#1F1300" loading={busy} disabled={busy} onPress={send}>
                  {t("ابعت اللينك", "Send link")}
                </Button>
              </>
            ) : (
              <>
                <Text variant="titleLarge" style={styles.title}>{t("بص على بريدك 📩", "Check your email 📩")}</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t(`بعتنا لينك على ${value}. افتحه واكتب الباسورد الجديد، وبعدها ارجع سجّل دخول بيه. لو مش لاقيه بُص في الـ Spam.`, `We sent a link to ${value}. Open it, set a new password, then sign in.`)}
                </Text>
                <Button mode="contained" buttonColor={ACCENT} textColor="#1F1300" onPress={() => router.replace("/(auth)/login")}>
                  {t("تسجيل الدخول", "Sign in")}
                </Button>
                <Button disabled={busy} loading={busy} onPress={send}>{t("ابعت اللينك تاني", "Resend link")}</Button>
              </>
            )}
            {error && <HelperText type="error" visible>{error}</HelperText>}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", paddingHorizontal: 8 },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 24 },
  brand: { alignItems: "center", gap: 2 },
  logo: { color: "#fff", fontWeight: "900", letterSpacing: 4 },
  slogan: { color: ACCENT, fontWeight: "700", letterSpacing: 2 },
  title: { fontWeight: "800" },
  card: { borderRadius: 20, padding: 20, gap: 10, maxWidth: 480, width: "100%", alignSelf: "center" },
});
