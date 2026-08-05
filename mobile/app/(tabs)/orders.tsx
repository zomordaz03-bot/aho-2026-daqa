import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { Card, Chip, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ordersQuery } from "@/lib/queries";
import { ORDER_STATUS_AR, formatDate, formatEGP } from "@/lib/format";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { auth } from "@/lib/api";

export default function Orders() {
  const theme = useTheme();
  const router = useRouter();
  const authed = auth.isAuthenticated;
  const query = useQuery({ ...ordersQuery(), enabled: authed });

  if (!authed) {
    return (
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <EmptyState
          title="سجّل الدخول عشان تشوف طلباتك"
          body="كل طلباتك السابقة والحالية هتكون هنا."
          actionLabel="تسجيل الدخول"
          onAction={() => router.push("/(auth)/login")}
        />
      </SafeAreaView>
    );
  }

  const orders = query.data ?? [];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Text variant="titleLarge" style={styles.title}>
        طلباتي
      </Text>

      {query.isError ? (
        <ErrorState message={(query.error as Error)?.message} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} />
          }
          renderItem={({ item }) => {
            const storeName =
              typeof item.storeId === "object" ? item.storeId.name : "متجر AHO";
            const done = item.status === "delivered" || item.status === "cancelled";
            return (
              <Card style={styles.card} onPress={() => router.push(`/order/${item._id}`)}>
                <Card.Content style={{ gap: 6 }}>
                  <View style={styles.row}>
                    <Text variant="titleMedium" numberOfLines={1} style={{ flex: 1 }}>
                      {storeName}
                    </Text>
                    <Chip
                      compact
                      style={{
                        backgroundColor: done
                          ? theme.colors.surfaceVariant
                          : theme.colors.primaryContainer,
                      }}
                    >
                      {ORDER_STATUS_AR[item.status] ?? item.status}
                    </Chip>
                  </View>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {formatDate(item.createdAt)} · {item.items?.length ?? 0} صنف
                  </Text>
                  <Text variant="titleSmall" style={{ fontWeight: "800" }}>
                    {formatEGP(item.total)}
                  </Text>
                </Card.Content>
              </Card>
            );
          }}
          ListEmptyComponent={
            query.isLoading ? (
              <View style={{ gap: 12 }}>
                <Skeleton height={92} radius={16} />
                <Skeleton height={92} radius={16} />
              </View>
            ) : (
              <EmptyState
                title="لسه مفيش طلبات"
                body="أول طلب ليك على AHO على بعد ضغطة."
                actionLabel="تصفّح المتاجر"
                onAction={() => router.push("/(tabs)/home")}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontWeight: "900", paddingHorizontal: 16, paddingVertical: 8 },
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { borderRadius: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
