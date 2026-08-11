import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { ApiError, api } from "@/lib/api";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, BRAND } from "@/lib/theme";

type FormValues = { phone: string };

/**
 * AHO accounts are passwordless (OTP), so "forgot password" is really
 * "recover access": we re-send a one-time code to the registered number.
 */
export default function ForgotPassword() {
  const router = useRouter();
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
      await api("/auth/request-otp", { method: "POST", body: JSON.stringify({ phone }) });
      router.push({ pathname: "/(auth)/verify", params: { phone } });
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : t("تعذّر إرسال الكود، حاول تاني.", "Couldn't send the code, try again."),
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
              {t("استعادة الدخول", "Recover access")}
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {t(
                "حساب AHO من غير باسورد — اكتب رقمك وهنبعتلك كود دخول جديد.",
                "AHO accounts are passwordless — enter your number and we'll send a fresh login code.",
              )}
            </Text>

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
              {t("إرسال كود الدخول", "Send login code")}
            </Button>

            <Card mode="contained" style={{ marginTop: 4 }}>
              <Card.Content>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t(
                    "لو الرقم اتغير، كلّم الدعم من مركز المساعدة وهنحوّل حسابك.",
                    "Changed your number? Contact support and we'll transfer your account.",
                  )}
                </Text>
              </Card.Content>
            </Card>

            <Button onPress={() => router.replace("/(auth)/login")} disabled={loading}>
              {t("رجوع لتسجيل الدخول", "Back to sign in")}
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
