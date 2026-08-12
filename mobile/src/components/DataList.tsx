import { useCallback, useMemo, useRef, type ReactElement, type ReactNode } from "react";
import { FlatList, RefreshControl, View, type FlatListProps } from "react-native";
import { ActivityIndicator, Text, useTheme } from "react-native-paper";
import { EmptyState, ErrorState } from "./States";
import { spacing } from "@/lib/theme";

type Props<T> = {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: FlatListProps<T>["renderItem"];
  isLoading?: boolean;
  isRefetching?: boolean;
  error?: unknown;
  onRefresh?: () => void;
  onEndReached?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  skeleton?: ReactNode;
  emptyTitle?: string;
  emptyBody?: string;
  emptyIcon?: React.ComponentProps<typeof EmptyState>["icon"];
  emptyAction?: { label: string; onPress: () => void };
  header?: ReactElement | null;
  numColumns?: number;
  columnWrapperStyle?: FlatListProps<T>["columnWrapperStyle"];
  /** Fixed row height enables getItemLayout — big win on long lists. */
  itemHeight?: number;
  contentContainerStyle?: FlatListProps<T>["contentContainerStyle"];
  keyboardShouldPersistTaps?: FlatListProps<T>["keyboardShouldPersistTaps"];
  accessibilityLabel?: string;
};

/**
 * One list widget for every browse screen: pull-to-refresh, endless
 * pagination, skeleton / empty / error states — so screens only supply data.
 *
 * Scrolling is tuned for low-end Androids: clipped off-screen rows, small
 * render batches and a fixed-height fast path when the caller knows the row
 * height.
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
  hasNextPage,
  isFetchingNextPage,
  skeleton,
  emptyTitle = "مفيش نتائج",
  emptyBody,
  emptyIcon,
  emptyAction,
  header,
  numColumns,
  columnWrapperStyle,
  itemHeight,
  contentContainerStyle,
  keyboardShouldPersistTaps,
  accessibilityLabel,
}: Props<T>) {
  const theme = useTheme();
  // Guards the double-fire FlatList does when momentum settles.
  const endGuard = useRef(false);

  const handleEndReached = useCallback(() => {
    if (!onEndReached || endGuard.current) return;
    if (hasNextPage === false || isFetchingNextPage) return;
    endGuard.current = true;
    onEndReached();
    setTimeout(() => {
      endGuard.current = false;
    }, 600);
  }, [onEndReached, hasNextPage, isFetchingNextPage]);

  const getItemLayout = useMemo(
    () =>
      itemHeight
        ? (_: unknown, index: number) => ({
            length: itemHeight,
            offset: itemHeight * index,
            index,
          })
        : undefined,
    [itemHeight],
  );

  const refreshControl = useMemo(
    () =>
      onRefresh ? (
        <RefreshControl
          refreshing={Boolean(isRefetching)}
          onRefresh={onRefresh}
          colors={[theme.colors.primary]}
          tintColor={theme.colors.primary}
          progressBackgroundColor={theme.colors.surface}
        />
      ) : undefined,
    [onRefresh, isRefetching, theme.colors.primary, theme.colors.surface],
  );

  if (error && data.length === 0 && !isLoading) {
    return <ErrorState error={error} onRetry={onRefresh} />;
  }

  return (
    <FlatList
      data={data}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={header}
      numColumns={numColumns}
      columnWrapperStyle={columnWrapperStyle}
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      keyboardDismissMode="on-drag"
      accessibilityLabel={accessibilityLabel}
      onEndReachedThreshold={0.5}
      onEndReached={handleEndReached}
      refreshControl={refreshControl}
      getItemLayout={getItemLayout}
      removeClippedSubviews
      initialNumToRender={6}
      maxToRenderPerBatch={8}
      updateCellsBatchingPeriod={60}
      windowSize={7}
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={{ paddingVertical: spacing.xl, gap: spacing.sm, alignItems: "center" }}>
            <ActivityIndicator animating color={theme.colors.primary} />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              بنجيب المزيد...
            </Text>
          </View>
        ) : data.length > 0 && hasNextPage === false ? (
          <Text
            variant="bodySmall"
            style={{
              textAlign: "center",
              paddingVertical: spacing.xl,
              color: theme.colors.onSurfaceVariant,
            }}
          >
            وصلت لآخر النتائج
          </Text>
        ) : null
      }
      ListEmptyComponent={
        isLoading ? (
          <View style={{ gap: spacing.xs }}>{skeleton}</View>
        ) : (
          <EmptyState
            title={emptyTitle}
            body={emptyBody}
            icon={emptyIcon}
            actionLabel={emptyAction?.label}
            onAction={emptyAction?.onPress}
          />
        )
      }
    />
  );
}
