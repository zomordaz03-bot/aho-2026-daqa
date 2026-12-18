import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { TileMap } from "@/components/TileMap";
import { Button, Text, useTheme } from "react-native-paper";
import type { Zone } from "@/lib/types";
import { SERVICE_OPEN, SERVICE_CLOSED } from "@/lib/theme";
import { zoneAtPoint } from "@/lib/service-coverage";
import { detectLocation } from "@/lib/geo";

/** Neutral map view only; never seeds an address or authorises delivery. */
const FALLBACK = { latitude: 31.1822, longitude: 31.8644 };

export type Coords = { lat: number; lng: number };

/**
 * Map picker (built-in tile map, no native SDK) used when adding or editing a delivery address.
 * The user drags the map; the centre pin is the saved location.
 */
export default function LocationPicker({
  value,
  onChange,
  height = 200,
  jump,
  zones = [],
  onLocated,
}: {
  value?: Coords | null;
  onChange: (coords: Coords) => void;
  height?: number;
  /** Moves the map here when it changes (e.g. GPS arrived after the form opened). */
  jump?: Coords | null;
  zones?: Zone[];
  onLocated?: (governorate: string | null) => void;
}) {
  const theme = useTheme();
  // Centre pushed into the map only by "use my location" (dragging is internal).
  const [jumpTo, setJumpTo] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);

  const initial = useMemo(
    () => ({
      latitude: value?.lat ?? FALLBACK.latitude,
      longitude: value?.lng ?? FALLBACK.longitude,
    }),
    // Only the first coordinates matter; later updates come from the map itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    if (jump) setJumpTo(jump);
  }, [jump?.lat, jump?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Stable callback so the map's drag handler isn't rebuilt mid-gesture.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const handleMove = useCallback((c: Coords) => onChangeRef.current(c), []);

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const detected = await detectLocation(true);
      if (!detected) {
        setDenied(true);
        return;
      }
      setDenied(false);
      const coords = { lat: detected.lat, lng: detected.lng };
      onChangeRef.current(coords);
      onLocated?.(detected.governorateAr ?? null);
      setJumpTo(coords);
    } catch {
      setDenied(true);
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <View style={[styles.mapWrap, { height, borderColor: theme.colors.outlineVariant }]}>
        <TileMap
          height={height}
          pannable
          showZoom
          zoom={16}
          center={jumpTo ?? { lat: initial.latitude, lng: initial.longitude }}
          onCenterChange={handleMove}
          serviceZones={zones}
        />
        <View pointerEvents="none" style={styles.centerPin}>
          <View style={[styles.pin, { backgroundColor: value && zoneAtPoint(value, zones) ? SERVICE_OPEN : SERVICE_CLOSED }]} />
          <View style={[styles.pinStem, { backgroundColor: value && zoneAtPoint(value, zones) ? SERVICE_OPEN : SERVICE_CLOSED }]} />
        </View>
      </View>
      <View style={styles.legend}>
        <View style={[styles.legendSwatch, { backgroundColor: SERVICE_OPEN }]} />
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}>
          المناطق الخضرا متاح فيها التوصيل. حرّك الخريطة لحد ما الدبوس يبقى على عنوانك.
        </Text>
      </View>

      <View style={styles.row}>
        <Button
          compact
          icon="crosshairs-gps"
          loading={locating}
          disabled={locating}
          onPress={useMyLocation}
        >
          استخدم موقعي الحالي
        </Button>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}>
          {value
            ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
            : "حرّك الخريطة لتحديد المكان"}
        </Text>
      </View>

      {denied && (
        <Text variant="bodySmall" style={{ color: theme.colors.error }}>
          مقدرناش نجيب موقعك — فعّل إذن الموقع من إعدادات الجهاز أو حدد المكان يدويًا.
        </Text>
      )}
      {value && zones.length > 0 && !zoneAtPoint(value, zones) && (
        <Text variant="bodySmall" style={{ color: theme.colors.error }}>
          الموقع الحالي خارج مناطق الخدمة المتاحة. مش هنختار منطقة تانية بدل موقعك.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendSwatch: { width: 12, height: 12, borderRadius: 3, opacity: 0.7 },
  mapWrap: { borderRadius: 14, overflow: "hidden", borderWidth: 1 },
  centerPin: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  pin: { width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: "#fff" },
  pinStem: { width: 2, height: 14, marginTop: -2 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
