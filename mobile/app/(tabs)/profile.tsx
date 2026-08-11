import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  Avatar,
  Button,
  Card,
  Dialog,
  Divider,
  List,
  Portal,
  Text,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { meQuery } from "@/lib/queries";
import { auth } from "@/lib/api";
import { usePrefs } from "@/lib/prefs";
import { cart } from "@/lib/cart";
import { Skeleton } from "@/components/States";
import { ACCENT } from "@/lib/theme";

export default function Profile() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { t } = usePrefs();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const me = useQuery(meQuery());
  const user = me.data;

  const logout = () => {
    auth.clear();
    cart.clear();
    qc.clear();
    setConfirmLogout(false);
    router.replace("/(auth)/login");
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card mode="contained" style={{ backgroundColor: theme.colors.primary }}>
          <Card.Content style={styles.header}>
            <Avatar.Text
              size={58}
              label={(user?.name ?? "A").slice(0, 1).toUpperCase()}
              style={{ backgroundColor: ACCENT }}
              color="#1F1300"
            />
            <View style={{ flex: 1, gap: 4 }}>
              {me.isLoading ? (
                <>
                  <Skeleton height={18} width="55%" />
                  <Skeleton height={14} width="40%" />
                </>
              ) : (
                <>
                  <Text
                    variant="titleMedium"
                    style={{ color: theme.colors.onPrimary, fontWeight: "800" }}
                  >
                    {user?.name || t("مرحباً بيك في AHO", "Welcome to AHO")}
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onPrimary, opacity: 0.85 }}
                  >
                    {user?.phone || t("سجّل دخولك عشان تكمّل", "Sign in to continue")}
                  </Text>
                </>
              )}
            </View>
          </Card.Content>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Section>
            <List.Subheader>{t("حسابي", "My account")}</List.Subheader>
            <List.Item
              title={t("طلباتي", "My orders")}
              left={(p) => <List.Icon {...p} icon="receipt" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/(tabs)/orders")}
            />
            <Divider />
            <List.Item
              title={t("عناوين التوصيل", "Delivery addresses")}
              left={(p) => <List.Icon {...p} icon="map-marker-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/addresses")}
            />
            <Divider />
            <List.Item
              title={t("محفظة AHO Pay", "AHO Pay wallet")}
              left={(p) => <List.Icon {...p} icon="wallet-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/(tabs)/wallet")}
            />
            <Divider />
            <List.Item
              title={t("المفضلة", "Favorites")}
              left={(p) => <List.Icon {...p} icon="heart-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/favorites")}
            />
            <Divider />
            <List.Item
              title={t("ادعُ أصدقاءك", "Invite friends")}
              description={t("رصيد لك ولصاحبك", "Credit for you and your friend")}
              left={(p) => <List.Icon {...p} icon="gift-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/referral")}
            />
            <Divider />
            <List.Item
              title={t("الكوبونات", "Coupons")}
              left={(p) => <List.Icon {...p} icon="ticket-percent-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/coupons")}
            />
            <Divider />
            <List.Item
              title={t("الإشعارات", "Notifications")}
              left={(p) => <List.Icon {...p} icon="bell-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/notifications")}
            />
          </List.Section>
        </Card>

        <Card mode="outlined" style={styles.card}>
          <List.Section>
            <List.Subheader>{t("الدعم والإعدادات", "Support & settings")}</List.Subheader>
            <List.Item
              title={t("الإعدادات", "Settings")}
              description={t("اللغة، المظهر، الإشعارات", "Language, theme, notifications")}
              left={(p) => <List.Icon {...p} icon="cog-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/settings")}
            />
            <Divider />
            <List.Item
              title={t("مركز المساعدة", "Help Center")}
              left={(p) => <List.Icon {...p} icon="lifebuoy" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/support")}
            />
            <Divider />
            <List.Item
              title={t("اتصل بنا", "Contact us")}
              left={(p) => <List.Icon {...p} icon="headset" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/contact")}
            />
            <Divider />
            <List.Item
              title={t("عن التطبيق", "About AHO")}
              left={(p) => <List.Icon {...p} icon="information-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/about")}
            />
            <Divider />
            <List.Item
              title={t("سياسة الخصوصية", "Privacy Policy")}
              left={(p) => <List.Icon {...p} icon="shield-lock-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/privacy")}
            />
            <Divider />
            <List.Item
              title={t("الشروط والأحكام", "Terms & Conditions")}
              left={(p) => <List.Icon {...p} icon="file-document-outline" />}
              right={(p) => <List.Icon {...p} icon="chevron-left" />}
              onPress={() => router.push("/terms")}
            />
          </List.Section>
        </Card>

        <Button
          mode="outlined"
          textColor={theme.colors.error}
          icon="logout"
          onPress={() => setConfirmLogout(true)}
        >
          {t("تسجيل الخروج", "Log out")}
        </Button>
        <Text
          variant="bodySmall"
          style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}
        >
          AHO · All Home Order
        </Text>
      </ScrollView>

      <Portal>
        <Dialog visible={confirmLogout} onDismiss={() => setConfirmLogout(false)}>
          <Dialog.Title>{t("تسجيل الخروج", "Log out")}</Dialog.Title>
          <Dialog.Content>
            <Text>{t("متأكد إنك عايز تخرج من حسابك؟", "Are you sure you want to log out?")}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmLogout(false)}>{t("إلغاء", "Cancel")}</Button>
            <Button textColor={theme.colors.error} onPress={logout}>
              {t("خروج", "Log out")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8 },
  card: { borderRadius: 18, overflow: "hidden" },
});
