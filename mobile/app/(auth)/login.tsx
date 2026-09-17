import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { Controller, useForm } from "react-hook-form";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, api, auth, type AuthTokens } from "@/lib/api";
import { ACCENT, BRAND } from "@/lib/theme";
import { takePushRoute } from "@/lib/deep-links";
import { usePrefs } from "@/lib/prefs";

type FormValues = { phone: string; password: string };

/** OTP sign-in is disabled until the SMS provider is live — phone + password only. */
export default function Login() {
  const router = useRouter();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const theme = useTheme();
  const qc = useQueryClient();
  const { t } = usePrefs();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [secure, setSecure] = useState(true);

  const { control, handleSubmit, formState } = useForm<FormValues>({
    defaultValues: { phone: "", password: "" },
    mode: "onChange",
  });

  const onSubmit = handleSubmit(async ({ phone, password }) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api<AuthTokens>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ phone, password, client: "mobile" }),
      });
      auth.set(res);
      await qc.invalidateQueries();
      const queued = takePushRoute();
      const target = redirect ?? queued?.path;
      router.replace("/(tabs)/home");
      if (target && !target.startsWith("/(tabs)/home")) router.push(target as never);
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : t("تعذّر تسجيل الدخول، حاول تاني.", "Couldn't sign in, try again."),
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
              {t("تسجيل الدخول", "Sign in")}
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {t(
                "اكتب رقم موبايلك وكلمة المرور الخاصة بحسابك.",
                "Enter your phone number and password.",
              )}
            </Text>

            <Controller
              control={control}
              name="phone"
              rules={{
                required: t("الرقم مطلوب", "Phone number is required"),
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
              disabled={loading || !formState.isValid}
              onPress={onSubmit}
            >
              {t("دخول", "Sign in")}
            </Button>

            <Button onPress={() => router.push("/(auth)/forgot-password")} disabled={loading}>
              {t("نسيت كلمة المرور؟", "Forgot your password?")}
            </Button>

            <Button
              mode="outlined"
              onPress={() => router.push("/(auth)/register")}
              disabled={loading}
            >
              {t("إنشاء حساب جديد", "Create a new account")}
            </Button>

            <Button onPress={() => router.replace("/(tabs)/home")} disabled={loading}>
              {t("تصفّح من غير تسجيل", "Browse without signing in")}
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
  card: {
    borderRadius: 20,
    padding: 20,
    gap: 10,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
});
