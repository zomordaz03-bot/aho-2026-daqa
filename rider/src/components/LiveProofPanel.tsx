import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import type { ProofStage } from "../../../shared/rider-commerce";
import type { CommerceAdapter, RiderDeviceAdapter } from "../lib/commerce-adapter";
import { captureAndUploadProof } from "../lib/proof-flow";
import { styles } from "./CommerceFrame";

export function LiveProofPanel({ orderId, stage, saved, api, device, onSaved, disabled = false }: {
  orderId: string; stage: ProofStage; saved: boolean; api: CommerceAdapter; device: RiderDeviceAdapter;
  onSaved: () => Promise<void>; disabled?: boolean;
}) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const mounted = useRef(true), locked = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const capture = async () => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError("");
    try {
      const receipt = await captureAndUploadProof(api, device, orderId, stage);
      if (receipt && mounted.current) await onSaved();
    } catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : "تعذر رفع الصورة"); }
    finally { locked.current = false; if (mounted.current) setBusy(false); }
  };
  const label = stage === "purchase" ? "إثبات شراء المنتجات" : stage === "pickup" ? "إثبات استلام الطلب" : "إثبات التسليم";
  return <View style={[styles.panel, { backgroundColor: theme.colors.surfaceVariant }]}>
    <Text variant="titleMedium" style={styles.heading}>{label}</Text>
    <Button icon={saved ? "check-circle" : "camera"} mode={saved ? "outlined" : "contained"}
      disabled={saved || busy || disabled} loading={busy} onPress={() => void capture()}>
      {saved ? "الصورة معتمدة" : "تصوير بالكاميرا"}
    </Button>
    {error ? <Text style={[styles.error, { color: theme.colors.error }]} accessibilityRole="alert">{error}</Text> : null}
  </View>;
}