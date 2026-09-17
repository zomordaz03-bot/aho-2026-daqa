import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, Checkbox, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, api, auth, type AuthTokens } from "@/lib/api";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, BRAND } from "@/lib/theme";

type FormValues = {
  name: string;
  phone: string;
  email: string;
  password: string;
  confirm: string;
};

/** Password sign-up — OTP is off until the SMS provider is live. */
export default function Register() {
  const router = useRouter();
  const theme = useTheme();
  const qc = useQueryClient();
  const { t } = usePrefs();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [agree, setAgree] = useState(false);
  const [secure, setSecure] = useState(true);

  const { control, handleSubmit, formState, watch } = useForm<FormValues>({
    defaultValues: { name: "", phone: "", email: "", password: "", confirm: "" },
    mode: "onChange",
  });

  const onSubmit = handleSubmit(async ({ name, phone, email, password }) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api<AuthTokens>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          phone,
          email: email.trim() || undefined,
          password,
          client: "mobile",
        }),
      });
      auth.set(res);
      await qc.invalidateQueries();
      router.replace("/(tabs)/home");
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : t("تعذّر إنشاء الحساب، حاول تاني.", "Couldn't create the account, try again."),
      );
    } finally {
      setLoading(false);
    }
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BRAND }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text variant="displaySmall" style={styles.logo}>
              AHO
            </Text>
            <Text style={styles.slogan}>All Home Order</Text>
          </View>

          <Animated.View
            entering={FadeInUp.duration(320)}
            style={[styles.card, { backgroundColor: theme.colors.surface }]}
          >
            <Text variant="titleLarge" style={{ fontWeight: "800" }}>
              {t("إنشاء حساب جديد", "Create your account")}
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {t(
                "اختار كلمة مرور واستخدمها مع رقم موبايلك في الدخول.",
                "Pick a password and use it with your phone number to sign in.",
              )}
            </Text>

            <Controller
              control={control}
              name="name"
              rules={{
                required: t("الاسم مطلوب", "Name is required"),
                minLength: { value: 2, message: t("اسم قصير جداً", "Name is too short") },
              }}
              render={({ field, fieldState }) => (
                <View>
                  <TextInput
                    label={t("الاسم بالكامل", "Full name")}
                    mode="outlined"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    left={<TextInput.Icon icon="account" />}
                    error={Boolean(fieldState.error)}
                  />
                  <HelperText type="error" visible={Boolean(fieldState.error)}>
                    {fieldState.error?.message}
                  </HelperText>
                </View>
              )}
            />

            <Controller
              control={control}
              name="phone"
              rules={{
                required: t("الرقم مطلوب", "Phone is required"),
                pattern: {
                  value: /^01[0-2,5]\d{8}$/,
                  message: t("رقم موبايل مصري غير صحيح", "Invalid Egyptian mobile number"),
                },
              }}
              render={({ field, fieldState }) => (
                <View>
                  <TextInput
                    label={t("رقم الموبايل", "Mobile number")}
                    mode="outlined"
                    keyboardType="phone-pad"
                    maxLength={11}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    left={<TextInput.Icon icon="phone" />}
                    error={Boolean(fieldState.error)}
                  />
                  <HelperText type="error" visible={Boolean(fieldState.error)}>
                    {fieldState.error?.message}
                  </HelperText>
                </View>
              )}
            />

            <Controller
              control={control}
              name="email"
              rules={{
                pattern: {
                  value: /^$|^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
                  message: t("بريد غير صحيح", "Invalid email"),
                },
              }}
              render={({ field, fieldState }) => (
                <View>
                  <TextInput
                    label={t("البريد الإلكتروني (اختياري)", "Email (optional)")}
                    mode="outlined"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    left={<TextInput.Icon icon="email-outline" />}
                    error={Boolean(fieldState.error)}
                  />
                  <HelperText type="error" visible={Boolean(fieldState.error)}>
                    {fieldState.error?.message}
                  </HelperText>
                </View>
              )}
            />

            <Controller
              control={control}
              name="password"
              rules={{
                required: t("كلمة المرور مطلوبة", "Password is required"),
                minLength: {
                  value: 6,
                  message: t("6 حروف أو أرقام على الأقل", "At least 6 characters"),
                },
              }}
              render={({ field, fieldState }) => (
                <View>
                  <TextInput
                    label={t("كلمة المرور", "Password")}
                    mode="outlined"
                    secureTextEntry={secure}
                    autoCapitalize="none"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    left={<TextInput.Icon icon="lock-outline" />}
                    right={
                      <TextInput.Icon
                        icon={secure ? "eye-outline" : "eye-off-outline"}
                        onPress={() => setSecure((v) => !v)}
                      />
                    }
                    error={Boolean(fieldState.error)}
                  />
                  <HelperText type="error" visible={Boolean(fieldState.error)}>
                    {fieldState.error?.message}
                  </HelperText>
                </View>
              )}
            />

            <Controller
              control={control}
              name="confirm"
              rules={{
                required: t("أكّد كلمة المرور", "Confirm your password"),
                validate: (value) =>
                  value === watch("password") ||
                  t("كلمتا المرور غير متطابقتين", "Passwords don't match"),
              }}
              render={({ field, fieldState }) => (
                <View>
                  <TextInput
                    label={t("تأكيد كلمة المرور", "Confirm password")}
                    mode="outlined"
                    secureTextEntry={secure}
                    autoCapitalize="none"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    left={<TextInput.Icon icon="lock-check-outline" />}
                    error={Boolean(fieldState.error)}
                  />
                  <HelperText type="error" visible={Boolean(fieldState.error)}>
                    {fieldState.error?.message}
                  </HelperText>
                </View>
              )}
            />

            <View style={styles.agreeRow}>
              <Checkbox status={agree ? "checked" : "unchecked"} onPress={() => setAgree(!agree)} />
              <Text
                variant="bodySmall"
                style={{ flex: 1, color: theme.colors.onSurfaceVariant }}
                onPress={() => setAgree(!agree)}
              >
                {t("موافق على الشروط وسياسة الخصوصية", "I agree to the Terms and Privacy Policy")}
              </Text>
            </View>

            {error && (
              <HelperText type="error" visible>
                {error}
              </HelperText>
            )}

            <Button
              mode="contained"
              buttonColor={ACCENT}
              textColor="#1F1300"
              loading={loading}
              disabled={loading || !formState.isValid || !agree}
              onPress={onSubmit}
            >
              {t("إنشاء الحساب", "Create account")}
            </Button>

            <Button onPress={() => router.replace("/(auth)/login")} disabled={loading}>
              {t("عندي حساب بالفعل", "I already have an account")}
            </Button>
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
  agreeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  card: {
    borderRadius: 20,
    padding: 20,
    gap: 6,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
});
