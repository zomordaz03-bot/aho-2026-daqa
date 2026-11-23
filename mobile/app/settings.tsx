import { useState } from "react";
import { BrandAppbar } from "@/components/BrandAppbar";
import { Alert, DevSettings, Linking, ScrollView, StyleSheet, View } from "react-native";
import * as Updates from "expo-updates";
import {
  Appbar,
  Button,
  Card,
  Divider,
  List,
  RadioButton,
  Snackbar,
  Switch,
  Text,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { usePrefs, type Language, type ThemeMode } from "@/lib/prefs";
import { usePushPermission } from "@/lib/push-permission";

export default function Settings() {
  const theme = useTheme();
  const router = useRouter();
  const { t, language, setLanguage, theme: mode, setThemeMode } = usePrefs();

  const [toast, setToast] = useState<string | null>(null);
  const { status: pushStatus, busy, request, openSettings } = usePushPermission();
  const pushGranted = pushStatus === "granted";

  const togglePush = async (next: boolean) => {
    if (!next) {
      setToast(
        t(
          "لإيقاف الإشعارات افتح إعدادات النظام للتطبيق.",
          "Turn notifications off from the system settings.",
        ),
      );
      openSettings();
      return;
    }
    const result = await request();
    if (result === "granted") {
      setToast(t("تم تفعيل الإشعارات 🎉", "Notifications enabled 🎉"));
    } else {
      setToast(
        t(
          "الجهاز رافض الإشعارات — شوف خطوات التفعيل اليدوي.",
          "The device blocked notifications — see the manual steps.",
        ),
      );
      router.push("/notification-settings");
    }
  };

  const changeLanguage = async (lang: Language) => {
    const changed = setLanguage(lang);
    if (changed) {
      if (Updates.isEnabled) {
        try { await Updates.reloadAsync(); return; } catch { /* fall through */ }
      } else if (typeof __DEV__ !== "undefined" && __DEV__) { DevSettings.reload(); return; }
      Alert.alert(t("اللغة", "Language"), lang === "ar" ? "اقفل التطبيق وافتحه لتطبيق اتجاه اللغة." : "Close and reopen the app to apply the language direction.");
    }
    setToast(lang === "ar" ? "تم التحويل للعربية ✅" : "Switched to English ✅");
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={[]}>
      <BrandAppbar>
        <Appbar.Action icon="arrow-right" accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))}
        />
        <Appbar.Content title={t("الإعدادات", "Settings")} />
      </BrandAppbar>

      <ScrollView contentContainerStyle={styles.content}>
        <Card mode="outlined" style={styles.card}>
          <List.Section>
            <List.Subheader>{t("اللغة", "Language")}</List.Subheader>
            <RadioButton.Group
              value={language}
              onValueChange={(v) => changeLanguage(v as Language)}
            >
              <RadioButton.Item label="العربية" value="ar" />
              <Divider />
              <RadioButton.Item label="English" value="en" />
            </RadioButton.Group>
          </List.Section>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Section>
            <List.Subheader>{t("المظهر", "Appearance")}</List.Subheader>
            <RadioButton.Group value={mode} onValueChange={(v) => setThemeMode(v as ThemeMode)}>
              <RadioButton.Item label={t("حسب النظام", "Follow system")} value="system" />
              <Divider />
              <RadioButton.Item label={t("فاتح", "Light")} value="light" />
              <Divider />
              <RadioButton.Item label={t("داكن", "Dark")} value="dark" />
            </RadioButton.Group>
          </List.Section>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Section>
            <List.Subheader>{t("الإشعارات", "Notifications")}</List.Subheader>
            <List.Item
              title={t("إشعارات الطلبات والعروض", "Order & offer notifications")}
              description={
                pushStatus === null
                  ? t("بنراجع الصلاحية...", "Checking permission...")
                  : pushGranted
                    ? t("مفعّلة على الجهاز", "Enabled on this device")
                    : pushStatus === "blocked"
                      ? t("متوقفة من إعدادات النظام", "Blocked in system settings")
                      : t("مش مفعّلة", "Not enabled")
              }
              onPress={() => router.push("/notification-settings")}
              left={(p) => <List.Icon {...p} icon="bell-ring-outline" />}
              right={() => (
                <Switch value={pushGranted} disabled={busy} onValueChange={togglePush} />
              )}
            />
            <Divider />
            <List.Item
              title={t("طريقة التفعيل اليدوي", "How to enable manually")}
              left={(p) => <List.Icon {...p} icon="help-circle-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/notification-settings")}
            />
            <Divider />
            <List.Item
              title={t("سجل الإشعارات", "Notification inbox")}
              left={(p) => <List.Icon {...p} icon="inbox-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/notifications")}
            />
          </List.Section>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Section>
            <List.Subheader>{t("الحساب والمساعدة", "Account & help")}</List.Subheader>
            <List.Item
              title={t("عناوين التوصيل", "Delivery addresses")}
              left={(p) => <List.Icon {...p} icon="map-marker-outline" />}
              onPress={() => router.push("/addresses")}
            />
            <Divider />
            <List.Item
              title={t("المساعدة والدعم", "Help & support")}
              left={(p) => <List.Icon {...p} icon="lifebuoy" />}
              onPress={() => router.push("/support")}
            />
            <Divider />
            <List.Item
              title={t("عن التطبيق", "About AHO")}
              left={(p) => <List.Icon {...p} icon="information-outline" />}
              onPress={() => router.push("/about")}
            />
          </List.Section>
        </Card>

        <View style={{ alignItems: "center", gap: 4 }}>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            AHO · All Home Orders · v2.0.0
          </Text>
          <Button compact onPress={() => Linking.openSettings().catch(() => {})}>
            {t("إعدادات النظام", "System settings")}
          </Button>
        </View>
      </ScrollView>

      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={4000}>
        {toast ?? ""}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  card: { borderRadius: 18, overflow: "hidden" },
});
