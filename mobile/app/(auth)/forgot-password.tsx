import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, BRAND } from "@/lib/theme";
import { api } from "@/lib/api";
import { EMAIL_RE } from "@/lib/otp";

type Step = "email" | "code" | "done";

/** Reset password with a 6-digit code sent to the registered email (or phone). */
export default function ForgotPassword() {
  const router = useRouter();
  const theme = useTheme();
  const { t } = usePrefs();
  const [step, setStep] = useState<Step>("email");
  const [contact, setContact] = useState("");
  const [code, setCode] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const value = contact.trim().toLowerCase();
  const isEmail = EMAIL_RE.test(value);
  const isPhone = /^01[0125]\d{8}$/.test(value.replace(/\D/g, ""));
  const target = isEmail ? { email: value } : { phone: value.replace(/\D/g, "") };

  function fail(e: unknown) {
    const err = e as { message?: string; status?: number; code?: string };
    if (err.status === 404 || err.code === "NOT_FOUND") {
      setUnavailable(true);
      setError(t("الخدمة دي بتتفعّل على السيرفر حاليًا — كلّم الدعم وهيغيّرلك الباسورد فورًا.", "This is being enabled — contact support meanwhile."));
    } else setError(err.message || t("حصلت مشكلة، حاول تاني", "Something went wrong"));
  }

  async function sendCode() {
    if (!isEmail && !isPhone) return setError(t("اكتب البريد أو رقم الموبايل المسجّل", "Enter your email or phone"));
    setBusy(true);
    setError(null);
    try {
      await api("/auth/forgot-password", { method: "POST", body: JSON.stringify(target), retry: false });
      setStep("code");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!/^\d{6}$/.test(code.trim())) return setError(t("الكود 6 أرقام", "Code is 6 digits"));
    if (pass.length < 8) return setError(t("الباسورد 8 حروف على الأقل", "Password must be 8+ characters"));
    if (pass !== pass2) return setError(t("الباسورد مش متطابق", "Passwords don't match"));
    setBusy(true);
    setError(null);
    try {
      await api("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ ...target, code: code.trim(), newPassword: pass, password: pass }),
        retry: false,
      });
      setStep("done");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BRAND }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text variant="displaySmall" style={styles.logo}>AHO</Text>
            <Text style={styles.slogan}>All Home Orders</Text>
          </View>

          <Animated.View entering={FadeInUp.duration(320)} style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            {step === "email" && (
              <>
                <Text variant="titleLarge" style={styles.title}>{t("نسيت كلمة المرور؟", "Forgot your password?")}</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t("اكتب البريد أو رقم الموبايل اللي سجّلت بيه، وهنبعتلك كود من 6 أرقام تغيّر بيه الباسورد.", "Enter your email or phone and we'll send a 6-digit code.")}
                </Text>
                <TextInput mode="outlined" label={t("البريد أو رقم الموبايل", "Email or phone")} value={contact} onChangeText={setContact} autoCapitalize="none" keyboardType="email-address" />
                <Button mode="contained" buttonColor={ACCENT} textColor="#1F1300" loading={busy} disabled={busy} onPress={sendCode}>
                  {t("ابعت الكود", "Send code")}
                </Button>
              </>
            )}

            {step === "code" && (
              <>
                <Text variant="titleLarge" style={styles.title}>{t("كلمة مرور جديدة", "New password")}</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t(`بعتنا الكود على ${value}. لو مش لاقيه بُص في الـ Spam.`, `We sent a code to ${value}.`)}
                </Text>
                <TextInput mode="outlined" label={t("الكود", "Code")} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6} />
                <TextInput mode="outlined" label={t("الباسورد الجديد", "New password")} value={pass} onChangeText={setPass} secureTextEntry={!show}
                  right={<TextInput.Icon icon={show ? "eye-off" : "eye"} onPress={() => setShow(!show)} />} />
                <TextInput mode="outlined" label={t("أكّد الباسورد", "Confirm password")} value={pass2} onChangeText={setPass2} secureTextEntry={!show} />
                <Button mode="contained" buttonColor={ACCENT} textColor="#1F1300" loading={busy} disabled={busy} onPress={reset}>
                  {t("غيّر الباسورد", "Change password")}
                </Button>
                <Button disabled={busy} onPress={sendCode}>{t("ابعت الكود تاني", "Resend code")}</Button>
              </>
            )}

            {step === "done" && (
              <>
                <Text variant="titleLarge" style={styles.title}>{t("تم تغيير الباسورد ✓", "Password changed ✓")}</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t("سجّل دخولك دلوقتي بالباسورد الجديد.", "Sign in with your new password.")}
                </Text>
                <Button mode="contained" buttonColor={ACCENT} textColor="#1F1300" onPress={() => router.replace("/(auth)/login")}>
                  {t("تسجيل الدخول", "Sign in")}
                </Button>
              </>
            )}

            {error && <HelperText type="error" visible>{error}</HelperText>}
            {unavailable && (
              <Button mode="outlined" onPress={() => router.push("/support")}>{t("تواصل مع الدعم", "Contact support")}</Button>
            )}
            {step !== "done" && (
              <Button onPress={() => (step === "code" ? setStep("email") : router.canGoBack() ? router.back() : router.replace("/(auth)/login"))}>
                {t("رجوع", "Back")}
              </Button>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 24 },
  brand: { alignItems: "center", gap: 2 },
  logo: { color: "#fff", fontWeight: "900", letterSpacing: 4 },
  slogan: { color: ACCENT, fontWeight: "700", letterSpacing: 2 },
  title: { fontWeight: "800" },
  card: { borderRadius: 20, padding: 20, gap: 10, maxWidth: 480, width: "100%", alignSelf: "center" },
});
