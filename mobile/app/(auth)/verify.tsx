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

export default function Verify() {
  const { phone, redirect } = useLocalSearchParams<{ phone?: string; redirect?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const qc = useQueryClient();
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
      setError(e instanceof ApiError ? e.message : "الكود غير صحيح.");
    } finally {
      setLoading(false);
    }
  });

  const resend = async () => {
    setSeconds(45);
    await api("/auth/request-otp", { method: "POST", body: JSON.stringify({ phone }) }).catch(() =>
      setError("تعذّر إعادة الإرسال."),
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BRAND }}>
      <View style={styles.wrap}>
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text variant="titleLarge" style={{ fontWeight: "800" }}>
            كود التأكيد
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            بعتنا كود مكوّن من 6 أرقام على {phone}
          </Text>

          <Controller
            control={control}
            name="code"
            rules={{
              required: "الكود مطلوب",
              minLength: { value: 4, message: "الكود قصير" },
            }}
            render={({ field, fieldState }) => (
              <View>
                <TextInput
                  label="الكود"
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
            تأكيد الدخول
          </Button>

          <Button disabled={seconds > 0} onPress={resend}>
            {seconds > 0 ? `إعادة الإرسال بعد ${seconds} ثانية` : "إعادة إرسال الكود"}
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
