import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { Controller, useForm } from "react-hook-form";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, api, auth, type AuthTokens } from "@/lib/api";
import { ACCENT, BRAND } from "@/lib/theme";
import { takePushRoute } from "@/lib/deep-links";
import { usePrefs } from "@/lib/prefs";

export default function Verify() {
  const { phone, redirect } = useLocalSearchParams<{ phone?: string; redirect?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const qc = useQueryClient();
  const { t } = usePrefs();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(45);

  const { control, handleSubmit, formState } = useForm<{ code: string }>({
    defaultValues: { code: "" },
    mode: "onChange",
  });

  useEffect(() => {
    if (!phone) router.replace("/(auth)/login");
  }, [phone, router]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const onSubmit = handleSubmit(async ({ code }) => {
    setError(null);
    setLoading(true);
    try {
      const tokens = await api<AuthTokens>("/auth/verify-otp", {
        method: "POST",
        // `client: "mobile"` مهم: من غيره السيرفر بيرجّع كوكيز بس والتطبيق الأصلي محتاج التوكنز.
        body: JSON.stringify({ phone, code, client: "mobile" }),
      });
      auth.set(tokens);
      await qc.invalidateQueries();
      // A push/deep link may have been parked behind the login gate.
      const queued = takePushRoute();
      const target = redirect ?? queued?.path;
      router.replace("/(tabs)/home");
      if (target && !target.startsWith("/(tabs)/home")) router.push(target as never);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("الكود غير صحيح.", "Invalid code."));
    } finally {
      setLoading(false);
    }
  });

  const resend = async () => {
    setSeconds(45);
    await api("/auth/request-otp", { method: "POST", body: JSON.stringify({ phone }) }).catch(() =>
      setError(t("تعذّر إعادة الإرسال.", "Couldn't resend the code.")),
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BRAND }}>
      <View style={styles.wrap}>
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text variant="titleLarge" style={{ fontWeight: "800" }}>
            {t("كود التأكيد", "Verification code")}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {t("بعتنا كود مكوّن من 6 أرقام على", "We sent a 6-digit code to")} {phone}
          </Text>

          <Controller
            control={control}
            name="code"
            rules={{
              required: t("الكود مطلوب", "Code is required"),
              minLength: { value: 4, message: t("الكود قصير", "Code is too short") },
            }}
            render={({ field, fieldState }) => (
              <View>
                <TextInput
                  label={t("الكود", "Code")}
                  mode="outlined"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={field.value}
                  onChangeText={field.onChange}
                  error={Boolean(fieldState.error)}
                  left={<TextInput.Icon icon="shield-key-outline" />}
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
            {t("تأكيد الدخول", "Confirm")}
          </Button>

          <Button disabled={seconds > 0} onPress={resend}>
            {seconds > 0
              ? t(`إعادة الإرسال بعد ${seconds} ثانية`, `Resend in ${seconds}s`)
              : t("إعادة إرسال الكود", "Resend code")}
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", padding: 24 },
  card: {
    borderRadius: 20,
    padding: 20,
    gap: 8,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
});
