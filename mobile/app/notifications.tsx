import { useCallback } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Appbar, Badge, Card, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePrefs } from "@/lib/prefs";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  isUnread,
  notificationsApi,
  notificationsQuery,
  type AppNotification,
} from "@/lib/notifications-api";
import { routeForPush } from "@/lib/deep-links";
import { formatDate } from "@/lib/format";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { auth } from "@/lib/api";

const ICONS: Record<string, string> = {
  order: "receipt",
  order_confirmation: "check-decagram",
  wallet: "wallet-outline",
  transaction: "swap-horizontal",
  promo: "tag-outline",
};

export default function NotificationsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = usePrefs();
  const qc = useQueryClient();
  const authed = auth.isAuthenticated;

  const query = useQuery({ ...notificationsQuery(), enabled: authed });
  const items = query.data ?? [];
  const unreadCount = items.filter(isUnread).length;

  /** Optimistic read-state flip so the badge clears the instant you tap. */
  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["notifications"] });
      const prev = qc.getQueryData<AppNotification[]>(["notifications"]);
      qc.setQueryData<AppNotification[]>(["notifications"], (list) =>
        (list ?? []).map((n) =>
          n._id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
        ),
      );
      return { prev };
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(["notifications"], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAll = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["notifications"] });
      const prev = qc.getQueryData<AppNotification[]>(["notifications"]);
      const now = new Date().toISOString();
      qc.setQueryData<AppNotification[]>(["notifications"], (list) =>
        (list ?? []).map((n) => ({ ...n, isRead: true, readAt: now })),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["notifications"], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const openItem = useCallback(
    (n: AppNotification) => {
      if (isUnread(n)) markRead.mutate(n._id);
      const path = routeForPush({
        type: n.type,
        orderId: n.orderId,
        transactionId: n.transactionId,
      });
      if (path) router.push(path as never);
    },
    [markRead, router],
  );

  if (!authed) {
    return (
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <Appbar.Header mode="small" statusBarHeight={0}>
          <Appbar.Action icon="arrow-right" accessibilityLabel="رجوع" onPress={() => router.back()} />
          <Appbar.Content title={t("الإشعارات", "Notifications")} />
        </Appbar.Header>
        <EmptyState
          title={t("سجّل الدخول لمتابعة إشعاراتك", "Sign in to see your notifications")}
          body={t("هنبلغك بكل تحديث في طلبك ومحفظتك.", "We'll alert you about every order and wallet update.")}
          actionLabel={t("تسجيل الدخول", "Sign in")}
          onAction={() => router.push("/(auth)/login")}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.Action icon="arrow-right" accessibilityLabel="رجوع" onPress={() => router.back()} />
        <Appbar.Content
          title={t("الإشعارات", "Notifications")}
          subtitle={unreadCount ? t(`${unreadCount} غير مقروء`, `${unreadCount} unread`) : undefined}
        />
        {unreadCount > 0 && (
          <Appbar.Action
            icon="email-open-outline"
            disabled={markAll.isPending}
            onPress={() => markAll.mutate()}
          />
        )}
      </Appbar.Header>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          removeClippedSubviews
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={60}
          windowSize={7}
          data={items}
          keyExtractor={(n) => n._id}
          contentContainerStyle={styles.list}
          refreshing={query.isRefetching}
          onRefresh={() => query.refetch()}
          renderItem={({ item }) => {
            const unread = isUnread(item);
            return (
              <Card
                mode="outlined"
                onPress={() => openItem(item)}
                style={[
                  styles.card,
                  unread && {
                    backgroundColor: theme.colors.primaryContainer,
                    borderColor: theme.colors.primary,
                  },
                ]}
              >
                <Card.Content style={styles.row}>
                  <MaterialCommunityIcons
                    name={(ICONS[item.type ?? ""] ?? "bell-outline") as never}
                    size={22}
                    color={theme.colors.primary}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontWeight: unread ? "800" : "600" }}>{item.title}</Text>
                    {!!item.body && (
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {item.body}
                      </Text>
                    )}
                    <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {formatDate(item.createdAt)}
                    </Text>
                  </View>
                  {unread && <Badge size={10} />}
                </Card.Content>
              </Card>
            );
          }}
          ListEmptyComponent={
            query.isLoading ? (
              <View style={{ gap: 12 }}>
                <Skeleton height={80} radius={16} />
                <Skeleton height={80} radius={16} />
              </View>
            ) : (
              <EmptyState
                title={t("مفيش إشعارات", "No notifications")}
                body={t("أول ما يحصل جديد في طلبك هتلاقيه هنا.", "New order updates will show up here.")}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32, gap: 10 },
  card: { borderRadius: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
});
