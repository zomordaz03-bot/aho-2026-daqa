import { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Chip, Searchbar, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { APP_CATEGORIES, storesQuery } from "@/lib/queries";
import { StoreCard } from "@/components/StoreCard";
import { EmptyState, ErrorState, StoreCardSkeleton } from "@/components/States";

export default function Search() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [debounced, setDebounced] = useState("");

  useMemo(() => {
    const t = setTimeout(() => setDebounced(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const query = useQuery(storesQuery({ q: debounced, type }));
  const stores = query.data ?? [];

  const types = [
    { id: "all", label: "الكل" },
    { id: "restaurant", label: "مطاعم" },
    { id: "grocery", label: "سوبر ماركت" },
    { id: "pharmacy", label: "صيدليات" },
    { id: "coffee", label: "قهوة" },
    { id: "bakery", label: "حلويات" },
  ];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <View style={styles.header}>
        <Searchbar
          autoFocus={false}
          placeholder="اكتب اسم المتجر أو المنتج"
          value={q}
          onChangeText={setQ}
          style={{ borderRadius: 16 }}
        />
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={types}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
          renderItem={({ item }) => (
            <Chip selected={type === item.id} onPress={() => setType(item.id)}>
              {item.label}
            </Chip>
          )}
        />
      </View>

      {query.isError ? (
        <ErrorState message={(query.error as Error)?.message} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          data={stores}
          keyExtractor={(s) => s._id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <StoreCard store={item} onPress={() => router.push(`/store/${item._id}`)} />
          )}
          ListHeaderComponent={
            !debounced ? (
              <View style={{ gap: 8, marginBottom: 12 }}>
                <Text variant="titleMedium" style={{ fontWeight: "800" }}>
                  أقسام مشهورة
                </Text>
                <View style={styles.chips}>
                  {APP_CATEGORIES.map((c) => (
                    <Chip key={c.id} onPress={() => setQ(c.name)}>
                      {c.emoji} {c.name}
                    </Chip>
                  ))}
                </View>
              </View>
            ) : null
          }
          ListEmptyComponent={
            query.isLoading ? (
              <View>
                <StoreCardSkeleton />
                <StoreCardSkeleton />
              </View>
            ) : (
              <EmptyState
                title="مفيش نتائج"
                body="جرّب كلمة تانية أو غيّر القسم."
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 4 },
  list: { padding: 16, paddingBottom: 32 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
