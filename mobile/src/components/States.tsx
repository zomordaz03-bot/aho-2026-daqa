import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Text, useTheme } from "react-native-paper";

export function LoadingState({ label = "بنحمّل..." }: { label?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator animating color={theme.colors.primary} />
      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {label}
      </Text>
    </View>
  );
}

export function ErrorState({
  message = "حصلت مشكلة أثناء التحميل.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <Text variant="titleMedium">تعذّر التحميل</Text>
      <Text
        variant="bodyMedium"
        style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}
      >
        {message}
      </Text>
      {onRetry && (
        <Button mode="contained" onPress={onRetry}>
          إعادة المحاولة
        </Button>
      )}
    </View>
  );
}

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <Text variant="titleMedium">{title}</Text>
      {body && (
        <Text
          variant="bodyMedium"
          style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}
        >
          {body}
        </Text>
      )}
      {actionLabel && onAction && (
        <Button mode="contained-tonal" onPress={onAction}>
          {actionLabel}
        </Button>
      )}
    </View>
  );
}

/** Shimmer-free skeleton block sized by the caller. */
export function Skeleton({
  height = 16,
  width = "100%",
  radius = 8,
}: {
  height?: number;
  width?: number | `${number}%`;
  radius?: number;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        height,
        width,
        borderRadius: radius,
        backgroundColor: theme.colors.surfaceVariant,
        opacity: 0.8,
      }}
    />
  );
}

export function StoreCardSkeleton() {
  return (
    <View style={{ gap: 8, marginBottom: 16 }}>
      <Skeleton height={150} radius={18} />
      <Skeleton height={18} width="60%" />
      <Skeleton height={14} width="40%" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center", gap: 10, padding: 32 },
});
