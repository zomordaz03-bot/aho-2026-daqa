import { ScrollView, StyleSheet, View } from "react-native";
import { BrandAppbar } from "@/components/BrandAppbar";
import { Appbar, Button, Card, Divider, List, Switch, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@/components/Icon";
import { useRouter } from "expo-router";
import { usePrefs } from "@/lib/prefs";
import { manualSteps, usePushPermission } from "@/lib/push-permission";
import { useNotifyStages } from "@/lib/notify-prefs";
import { ACCENT } from "@/lib/theme";
import { dirIcon } from "@/lib/direction";

/**
 * Explains the notification permission state and — when the OS refuses to
 * prompt again — walks the user through enabling it manually.
 */
export default function NotificationSettings() {
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = usePrefs();
  const { status, busy, request, openSettings } = usePushPermission();
  const stagePrefs = useNotifyStages();

  const granted = status === "granted";
  const blocked = status === "blocked" || status === "denied";

  const headline = granted
    ? t("الإشعارات مفعّلة", "Notifications are on")
    : blocked
      ? t("الإشعارات متوقفة", "Notifications are off")
      : t("فعّل إشعارات الطلبات", "Turn on order notifications");

  const body = granted
    ? t(
        "هنبعتلك تحديثات الطلب أول بأول: قبول الطلب، التحضير، خروج الكابتن، والتسليم.",
        "You'll get every order update: accepted, preparing, on the way and delivered.",
      )
    : t(
        "من غير الإشعارات مش هتعرف حالة طلبك إلا لما تفتح التطبيق بنفسك.",
        "Without notifications you'll only see order updates when you open the app.",
      );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
      <BrandAppbar>
        <Appbar.Action icon={dirIcon("arrow-right")} accessibilityLabel="رجوع"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/settings"))}
        />
        <Appbar.Content title={t("الإشعارات", "Notifications")} />
      </BrandAppbar>

      <ScrollView contentContainerStyle={styles.content}>
        <Card mode="contained" style={styles.card}>
          <Card.Content style={{ alignItems: "center", gap: 10, paddingVertical: 20 }}>
            <View
              style={[styles.badge, { backgroundColor: granted ? theme.colors.primary : ACCENT }]}
            >
              <MaterialCommunityIcons
                name={granted ? "bell-check" : "bell-off-outline"}
                size={30}
                color={granted ? "#fff" : "#1F1300"}
              />
            </View>
            <Text variant="titleMedium" style={{ fontWeight: "800" }}>
              {headline}
            </Text>
            <Text style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}>
              {body}
            </Text>

            {!granted && (
              <Button
                mode="contained"
                buttonColor={ACCENT}
                textColor="#1F1300"
                loading={busy}
                disabled={busy}
                style={{ marginTop: 6 }}
                onPress={async () => {
                  const next = await request();
                  if (next !== "granted") openSettings();
                }}
              >
                {t("تفعيل الإشعارات", "Enable notifications")}
              </Button>
            )}
          </Card.Content>
        </Card>

        {!granted && (
          <Card mode="outlined" style={styles.card}>
            <List.Section>
              <List.Subheader>
                {t("لو الطلب اترفض — فعّلها يدويًا", "Denied? Enable it manually")}
              </List.Subheader>
              {manualSteps(language).map((step, i) => (
                <View key={step}>
                  {i > 0 && <Divider />}
                  <List.Item
                    title={step}
                    titleNumberOfLines={3}
                    left={() => (
                      <View
                        style={[styles.step, { backgroundColor: theme.colors.primaryContainer }]}
                      >
                        <Text style={{ fontWeight: "800" }}>{i + 1}</Text>
                      </View>
                    )}
                  />
                </View>
              ))}
            </List.Section>
            <Card.Actions>
              <Button icon="cog-outline" onPress={openSettings}>
                {t("افتح إعدادات النظام", "Open system settings")}
              </Button>
            </Card.Actions>
          </Card>
        )}

        <Card mode="outlined" style={styles.card}>
          <List.Subheader>{t("مراحل الطلب", "Order stages")}</List.Subheader>
          <Text
            variant="bodySmall"
            style={{ paddingHorizontal: 16, color: theme.colors.onSurfaceVariant }}
          >
            {t(
              "اختار المراحل اللي عايز تتنبّه فيها بس — الباقي هيوصل من غير صوت أو تنبيه.",
              "Pick the stages you want to be alerted about — the rest arrive silently.",
            )}
          </Text>
          {stagePrefs.all.map((stage, i) => (
            <View key={stage.status}>
              {i > 0 && <Divider />}
              <List.Item
                title={t(stage.ar, stage.en)}
                left={(p) => <List.Icon {...p} icon={stage.icon} />}
                right={() => (
                  <Switch
                    value={stagePrefs.stages.includes(stage.status)}
                    onValueChange={() => stagePrefs.toggle(stage.status)}
                  />
                )}
                onPress={() => stagePrefs.toggle(stage.status)}
              />
            </View>
          ))}
          <Card.Actions>
            <Button onPress={() => stagePrefs.setStages(stagePrefs.all.map((s) => s.status))}>
              {t("تفعيل الكل", "Enable all")}
            </Button>
            <Button onPress={() => stagePrefs.setStages([])}>{t("إيقاف الكل", "Mute all")}</Button>
          </Card.Actions>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Item
            title={t("سجل الإشعارات", "Notification inbox")}
            description={t("كل التنبيهات اللي وصلتك", "Everything we've sent you")}
            left={(p) => <List.Icon {...p} icon="inbox-outline" />}
            onPress={() => router.push("/notifications")}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { borderRadius: 18 },
  badge: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },
  step: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginStart: 8,
    alignSelf: "center",
  },
});
