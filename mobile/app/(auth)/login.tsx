import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { Controller, useForm } from "react-hook-form";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { ApiError, api } from "@/lib/api";
import { ACCENT, BRAND } from "@/lib/theme";

type FormValues = { phone: string };

export default function Login() {
  const router = useRouter();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const theme = useTheme();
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
      setError(e instanceof ApiError ? e.message : "تعذّر إرسال الكود، حاول تاني.");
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
              تسجيل الدخول
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              اكتب رقم موبايلك وهنبعتلك كود تأكيد.
            </Text>

            <Controller
              control={control}
              name="phone"
              rules={{
                required: "الرقم مطلوب",
                pattern: { value: /^01[0-2,5]\d{8}$/, message: "رقم موبايل مصري غير صحيح" },
              }}
              render={({ field, fieldState }) => (
                <View>
                  <TextInput
                    label="رقم الموبايل"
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
              إرسال كود التأكيد
            </Button>

            <Button onPress={() => router.push("/(auth)/forgot-password")} disabled={loading}>
              نسيت رقمي / مش وصلني كود
            </Button>

            <Button
              mode="outlined"
              onPress={() => router.push("/(auth)/register")}
              disabled={loading}
            >
              إنشاء حساب جديد
            </Button>

            <Button onPress={() => router.replace("/(tabs)/home")} disabled={loading}>
              تصفّح من غير تسجيل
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
