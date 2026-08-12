import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { Controller, useForm } from "react-hook-form";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { ApiError, api } from "@/lib/api";
import { ACCENT, BRAND } from "@/lib/theme";
import { usePrefs } from "@/lib/prefs";

type FormValues = { phone: string };

export default function Login() {
  const router = useRouter();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const theme = useTheme();
  const { t } = usePrefs();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, formState } = useForm<FormValues>({
    defaultValues: { phone: "" },
    mode: "onChange",
  });

  const onSubmit = handleSubmit(async ({ phone }) => {
    setError(null);
    setLoading(true);
    try {
      await api("/auth/request-otp", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      router.push({ pathname: "/(auth)/verify", params: { phone, redirect } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("تعذّر إرسال الكود، حاول تاني.", "Couldn't send the code, try again."));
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
              {t("اكتب رقم موبايلك وهنبعتلك كود تأكيد.", "Enter your phone number and we'll text you a code.")}
            </Text>

            <Controller
              control={control}
              name="phone"
              rules={{
                required: t("الرقم مطلوب", "Phone number is required"),
                pattern: { value: /^01[0-2,5]\d{8}$/, message: t("رقم موبايل مصري غير صحيح", "Invalid Egyptian mobile number") },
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
              {t("إرسال كود التأكيد", "Send verification code")}
            </Button>

            <Button onPress={() => router.push("/(auth)/forgot-password")} disabled={loading}>
              {t("نسيت رقمي / مش وصلني كود", "Didn't get a code?")}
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
