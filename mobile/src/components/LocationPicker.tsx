import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from "react-native-maps";
import { Button, Text, useTheme } from "react-native-paper";
import * as Location from "expo-location";
import { ACCENT } from "@/lib/theme";

/** Mansoura, Dakahlia — the operating centre of AHO. */
const FALLBACK = { latitude: 31.0409, longitude: 31.3785 };

export type Coords = { lat: number; lng: number };

/**
 * Google-Maps picker used when adding or editing a delivery address.
 * The user drags the map; the centre pin is the saved location.
 */
export default function LocationPicker({
  value,
  onChange,
  height = 200,
}: {
  value?: Coords | null;
  onChange: (coords: Coords) => void;
  height?: number;
}) {
  const theme = useTheme();
  const mapRef = useRef<MapView | null>(null);
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);

  const initial: Region = useMemo(
    () => ({
      latitude: value?.lat ?? FALLBACK.latitude,
      longitude: value?.lng ?? FALLBACK.longitude,
      latitudeDelta: 0.012,
      longitudeDelta: 0.012,
    }),
    // Only the first coordinates matter; later updates come from the map itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Seed a location for brand-new addresses so the pin isn't arbitrary.
  useEffect(() => {
    if (value) return;
    onChange({ lat: initial.latitude, lng: initial.longitude });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setDenied(true);
        return;
      }
      setDenied(false);
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      onChange(coords);
      mapRef.current?.animateToRegion(
        {
          latitude: coords.lat,
          longitude: coords.lng,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        },
        450,
      );
    } catch {
      setDenied(true);
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <View style={[styles.mapWrap, { height, borderColor: theme.colors.outlineVariant }]}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
          initialRegion={initial}
          onRegionChangeComplete={(r) => onChange({ lat: r.latitude, lng: r.longitude })}
        >
          {/* Marker mirrors the map centre for accessibility on older devices. */}
          {!!value && (
            <Marker coordinate={{ latitude: value.lat, longitude: value.lng }} pinColor={ACCENT} />
          )}
        </MapView>
        <View pointerEvents="none" style={styles.centerPin}>
          <View style={[styles.pin, { backgroundColor: theme.colors.primary }]} />
          <View style={[styles.pinStem, { backgroundColor: theme.colors.primary }]} />
        </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  mapWrap: { borderRadius: 14, overflow: "hidden", borderWidth: 1 },
  centerPin: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  pin: { width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: "#fff" },
  pinStem: { width: 2, height: 14, marginTop: -2 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
