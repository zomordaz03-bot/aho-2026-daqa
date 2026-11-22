import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
} from "react-native-reanimated";
import { useRouter } from "expo-router";
import { describeError, requiresLogin } from "@/lib/errors";
import { useAuthed } from "@/lib/api";
import { radius, spacing } from "@/lib/theme";

export function LoadingState({ label = "بنحمّل..." }: { label?: string }) {
  const theme = useTheme();
  return (
    <View
      style={styles.center}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <ActivityIndicator animating color={theme.colors.primary} />
      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Error surface used by every screen. Pass the raw `error` so the copy comes
 * from one place; `message` stays supported for hand-written cases.
 */
export function ErrorState({
  error,
  message,
  onRetry,
}: {
  error?: unknown;
  message?: string;
  onRetry?: () => void;
}) {
  const theme = useTheme();
  const friendly = describeError(error);
  const router = useRouter();
  const authed = useAuthed();
  const isAuth = requiresLogin(error, authed);
  const body = message ?? friendly.message;

  return (
    <View style={styles.center} accessible accessibilityRole="alert">
      <View style={[styles.badge, { backgroundColor: theme.colors.errorContainer }]}>
        <MaterialCommunityIcons
          name="wifi-off"
          size={26}
          color={theme.colors.error}
          accessibilityElementsHidden
        />
      </View>
      <Text variant="titleMedium">{message ? "تعذّر التحميل" : friendly.title}</Text>
      <Text
        variant="bodyMedium"
        style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}
      >
        {body}
      </Text>
      {isAuth ? (
        <Button mode="contained" onPress={() => router.replace("/(auth)/login")} accessibilityLabel="تسجيل الدخول">
          تسجيل الدخول
        </Button>
      ) : (
        onRetry && (
          <Button mode="contained" onPress={onRetry} accessibilityLabel="إعادة المحاولة">
            إعادة المحاولة
          </Button>
        )
      )}
    </View>
  );
}

export function EmptyState({
  title,
  body,
  icon = "package-variant",
  actionLabel,
  onAction,
}: {
  title: string;
  body?: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.center} accessible accessibilityLabel={`${title}. ${body ?? ""}`}>
      <View style={[styles.badge, { backgroundColor: theme.colors.primaryContainer }]}>
        <MaterialCommunityIcons
          name={icon}
          size={28}
          color={theme.colors.onPrimaryContainer}
          accessibilityElementsHidden
        />
      </View>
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

/**
 * Shimmering skeleton block. The pulse runs on the UI thread (Reanimated) so
 * long lists of placeholders never block the JS thread while data loads.
 */
export function Skeleton({
  height = 16,
  width = "100%",
  radius: r = radius.sm,
  style,
}: {
  height?: number;
  width?: number | `${number}%`;
  radius?: number;
  style?: object;
}) {
  const theme = useTheme();
  const pulse = useSharedValue(0.55);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 850, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const animated = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { height, width, borderRadius: r, backgroundColor: theme.colors.surfaceVariant },
        animated,
        style,
      ]}
    />
  );
}

export function StoreCardSkeleton() {
  return (
    <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
      <Skeleton height={150} radius={radius.xl} />
      <Skeleton height={18} width="60%" />
      <Skeleton height={14} width="40%" />
    </View>
  );
}

export function RowSkeleton() {
  return (
    <View style={styles.row}>
      <Skeleton height={56} width={56} radius={radius.md} />
      <View style={{ flex: 1, gap: spacing.sm }}>
        <Skeleton height={16} width="70%" />
        <Skeleton height={12} width="45%" />
      </View>
    </View>
  );
}

/** Repeats a skeleton `count` times — keeps screens from hand-rolling loops. */
export function SkeletonList({
  count = 4,
  variant = "card",
}: {
  count?: number;
  variant?: "card" | "row";
}) {
  const Item = variant === "card" ? StoreCardSkeleton : RowSkeleton;
  return (
    <View>
      {Array.from({ length: count }, (_, i) => (
        <Item key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.xxl,
  },
  badge: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
});
