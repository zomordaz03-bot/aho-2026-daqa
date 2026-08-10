import type { ReactElement, ReactNode } from "react";
import { FlatList, RefreshControl, View, type FlatListProps } from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { EmptyState, ErrorState } from "./States";

type Props<T> = {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: FlatListProps<T>["renderItem"];
  isLoading?: boolean;
  isRefetching?: boolean;
  error?: unknown;
  onRefresh?: () => void;
  onEndReached?: () => void;
  isFetchingNextPage?: boolean;
  skeleton?: ReactNode;
  emptyTitle?: string;
  emptyBody?: string;
  emptyAction?: { label: string; onPress: () => void };
  header?: ReactElement | null;
  contentContainerStyle?: FlatListProps<T>["contentContainerStyle"];
  keyboardShouldPersistTaps?: FlatListProps<T>["keyboardShouldPersistTaps"];
};

/**
 * One list widget for every browse screen: pull-to-refresh, endless
 * pagination, skeleton / empty / error states — so screens only supply data.
 */
export function DataList<T>({
  data,
  keyExtractor,
  renderItem,
  isLoading,
  isRefetching,
  error,
  onRefresh,
  onEndReached,
  isFetchingNextPage,
  skeleton,
  emptyTitle = "مفيش نتائج",
  emptyBody,
  emptyAction,
  header,
  contentContainerStyle,
  keyboardShouldPersistTaps,
}: Props<T>) {
  if (error && data.length === 0) {
    return <ErrorState message={(error as Error)?.message} onRetry={onRefresh} />;
  }

  return (
    <FlatList
      data={data}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={header}
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      onEndReachedThreshold={0.4}
      onEndReached={onEndReached}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={Boolean(isRefetching)} onRefresh={onRefresh} />
        ) : undefined
      }
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={{ paddingVertical: 20 }}>
            <ActivityIndicator animating />
          </View>
        ) : null
      }
      ListEmptyComponent={
        isLoading ? (
          <View style={{ gap: 4 }}>{skeleton}</View>
        ) : (
          <EmptyState
            title={emptyTitle}
            body={emptyBody}
            actionLabel={emptyAction?.label}
            onAction={emptyAction?.onPress}
          />
        )
      }
    />
  );
}
