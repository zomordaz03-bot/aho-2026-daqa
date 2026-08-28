import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Card, Text } from "react-native-paper";
import {
  PERMISSION_COPY,
  getPermissionState,
  onAppForeground,
  openSettings,
  requestBackground,
  requestForeground,
  type PermissionState,
} from "../lib/permissions";

/**
 * GPS onboarding gate. Shown after login and before the courier can go online.
 * Handles the three failure modes: services off, foreground denied,
 * background denied (recoverable through the settings deep-link).
 */
export default function LocationPermissionScreen({ onGranted }: { onGranted: () => void }) {
  const [state, setState] = useState<PermissionState | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const next = await getPermissionState();
    setState(next);
    if (next.level === "background" && next.servicesEnabled) onGranted();
  }, [onGranted]);

  useEffect(() => {
    void refresh();
    return onAppForeground(() => void refresh());
  }, [refresh]);

  const ask = async (background: boolean) => {
    setBusy(true);
    try {
      const next = background ? await requestBackground() : await requestForeground();
      setState(next);
      if (next.level === "background") onGranted();
      else if (background && !next.canAskBackground) await openSettings();
    } finally {
      setBusy(false);
    }
  };

  if (!state) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator />
      </View>
    );
  }

  const blocked = state.level === "none" && !state.canAskForeground;

  return (
    <View style={styles.screen}>
      <Text variant="headlineSmall" style={styles.title}>
        {PERMISSION_COPY.title}
      </Text>

      <Card mode="contained" style={styles.card}>
        <Card.Content>
          <Text variant="bodyMedium" style={styles.text}>
            {PERMISSION_COPY.foreground}
          </Text>
        </Card.Content>
      </Card>

      <Card mode="contained" style={styles.card}>
        <Card.Content>
          <Text variant="bodyMedium" style={styles.text}>
            {PERMISSION_COPY.background}
          </Text>
        </Card.Content>
      </Card>

      <Text variant="bodySmall" style={styles.hint}>
        {PERMISSION_COPY.battery}
      </Text>

      {!state.servicesEnabled ? (
        <Text variant="bodyMedium" style={styles.error}>
          {PERMISSION_COPY.servicesOff}
        </Text>
      ) : null}

      {blocked ? (
        <>
          <Text variant="bodyMedium" style={styles.error}>
            {PERMISSION_COPY.denied}
          </Text>
          <Button mode="contained" onPress={() => void openSettings()} style={styles.cta}>
            افتح الإعدادات
          </Button>
        </>
      ) : (
        <Button
          mode="contained"
          loading={busy}
          disabled={busy}
          onPress={() => void ask(state.level !== "none")}
          style={styles.cta}
        >
          {state.level === "none" ? "السماح بالوصول للموقع" : "السماح طول الوقت"}
        </Button>
      )}

      {state.level === "foreground" ? (
        <Button mode="text" onPress={onGranted} disabled={busy}>
          كمّل دلوقتي (التتبع هيشتغل والتطبيق مفتوح بس)
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, gap: 12, direction: "rtl" },
  center: { alignItems: "center", justifyContent: "center" },
  title: { textAlign: "right", fontWeight: "700", marginTop: 24 },
  card: { borderRadius: 16 },
  text: { textAlign: "right", lineHeight: 22 },
  hint: { textAlign: "right", opacity: 0.7, lineHeight: 20 },
  error: { textAlign: "right", color: "#DC2626" },
  cta: { marginTop: 8, borderRadius: 12 },
});
