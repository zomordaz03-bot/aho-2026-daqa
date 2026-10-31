import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { DealCard } from "@/components/FlashSale";
import { Skeleton } from "@/components/States";
import { fetchFlashDeals } from "@/lib/flash";
import { ACCENT } from "@/lib/theme";

export default function FlashSaleScreen() {
  const { stores } = useLocalSearchParams<{ stores?: string }>();
  const ids = String(stores ?? "").split(",").filter(Boolean);
  const q = useQuery({
    queryKey: ["flash-deals", ids],
    queryFn: () => fetchFlashDeals(ids),
    enabled: ids.length > 0,
    staleTime: 2 * 60_000,
  });
  const deals = q.data ?? [];

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.title}>Flash Sale</Text>
        <MaterialCommunityIcons name="lightning-bolt" size={24} color={ACCENT} />
      </View>
      <ScrollView contentContainerStyle={styles.grid}>
        {q.isLoading
          ? [0, 1, 2, 3].map((i) => <Skeleton key={i} width={160} height={220} radius={16} />)
          : deals.map((d) => <DealCard key={`${d.storeId}-${d.id}`} deal={d} />)}
        {!q.isLoading && deals.length === 0 && <Text style={styles.empty}>مفيش عروض متاحة دلوقتي</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FFF7E6" },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  title: { fontSize: 24, fontWeight: "900", color: "#0F172A" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12, padding: 12, paddingBottom: 32 },
  empty: { textAlign: "center", color: "#64748B", marginTop: 40, width: "100%" },
});
