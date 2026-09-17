import { StyleSheet, View } from "react-native";
import { Button, Card, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInUp } from "react-native-reanimated";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, BRAND } from "@/lib/theme";

/**
 * Password reset over SMS is off until the provider is live — point the
 * courier of this screen at support instead of sending an OTP.
 */
export default function ForgotPassword() {
  const router = useRouter();
  const theme = useTheme();
  const { t } = usePrefs();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BRAND }}>
      <View style={styles.scroll}>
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
            {t("نسيت كلمة المرور؟", "Forgot your password?")}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {t(
              "كلّم الدعم من مركز المساعدة وهنساعدك تستعيد حسابك وتعيّن كلمة مرور جديدة.",
              "Contact support from the help centre and we'll help you reset your password.",
            )}
          </Text>

          <Card mode="contained" style={{ marginTop: 4 }}>
            <Card.Content>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t(
                  "لو الرقم اتغير، الدعم هيحوّل حسابك على الرقم الجديد.",
                  "Changed your number? Support can move your account to the new one.",
                )}
              </Text>
            </Card.Content>
          </Card>

          <Button
            mode="contained"
            buttonColor={ACCENT}
            textColor="#1F1300"
            onPress={() => router.push("/support")}
          >
            {t("تواصل مع الدعم", "Contact support")}
          </Button>

          <Button onPress={() => router.replace("/(auth)/login")}>
            {t("رجوع لتسجيل الدخول", "Back to sign in")}
          </Button>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, justifyContent: "center", padding: 24, gap: 24 },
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
