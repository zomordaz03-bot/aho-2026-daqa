import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, Checkbox, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { ApiError, api } from "@/lib/api";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, BRAND } from "@/lib/theme";

type FormValues = { name: string; phone: string; email: string };

export default function Register() {
  const router = useRouter();
  const theme = useTheme();
  const { t } = usePrefs();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [agree, setAgree] = useState(false);

  const { control, handleSubmit, formState } = useForm<FormValues>({
    defaultValues: { name: "", phone: "", email: "" },
    mode: "onChange",
  });

  const onSubmit = handleSubmit(async ({ name, phone, email }) => {
    setError(null);
    setLoading(true);
    try {
      await api("/auth/request-otp", {
        method: "POST",
        body: JSON.stringify({ phone, name: name.trim(), email: email.trim() || undefined }),
      });
      router.push({ pathname: "/(auth)/verify", params: { phone, name: name.trim() } });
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
                "هنبعتلك كود تأكيد على رقم موبايلك.",
                "We'll send a verification code to your phone.",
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
