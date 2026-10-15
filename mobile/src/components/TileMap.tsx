import { memo, useEffect, useMemo, useRef, useState } from "react";
import { I18nManager, Image, PanResponder, Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { MaterialCommunityIcons } from "@/components/Icon";
import { tileUrlTemplate } from "@/lib/maps";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  TILE,
  centerOf,
  fitZoom,
  project,
  unproject,
  visibleTiles,
  type LatLng,
  type Px,
} from "@/lib/tile-math";

// Android swaps left/right for absolute views when the app is forced RTL
// (even inside direction:"ltr"), which mirrored tiles and reversed panning.
// Writing "right" there gets swapped back to a real left offset.
const X_KEY: "left" | "right" = Platform.OS === "android" && I18nManager.isRTL ? "right" : "left";

export type MapMarker = { id: string; coord: LatLng; color: string; icon: string; label?: string };

/**
 * Lightweight map drawn with plain images (raster tiles from the AHO maps
 * proxy). It replaces the native map SDK, which crashed the whole app on
 * Android when no Google Maps key was configured.
 */
function TileMapBase({
  height,
  markers = [],
  path,
  dashed,
  center,
  zoom: initialZoom = 15,
  fit,
  pannable = false,
  showZoom = false,
  dark = false,
  onCenterChange,
}: {
  height: number;
  markers?: MapMarker[];
  path?: LatLng[] | null;
  dashed?: boolean;
  /** Used when there is nothing to fit (picker mode / single point). */
  center?: LatLng;
  zoom?: number;
  /** Points to keep in frame; recomputed whenever they move. */
  fit?: LatLng[];
  pannable?: boolean;
  showZoom?: boolean;
  dark?: boolean;
  onCenterChange?: (c: LatLng) => void;
}) {
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(initialZoom);
  const [centerPx, setCenterPx] = useState<Px | null>(null);
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  const userMoved = useRef(false);

  const fitKey = (fit ?? []).map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join("|");
  const centerKey = center ? `${center.lat.toFixed(6)},${center.lng.toFixed(6)}` : "";

  // Frame the content whenever it changes (unless the user is exploring).
  useEffect(() => {
    if (!width || userMoved.current) return;
    const pts = fit && fit.length ? fit : center ? [center] : [];
    if (!pts.length) return;
    const z = pts.length > 1 ? fitZoom(pts, width, height) : initialZoom;
    setZoom(z);
    setCenterPx(centerOf(pts, z));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, fitKey, pannable ? "" : centerKey]);

  // Picker mode: follow external centre changes (e.g. "use my location").
  useEffect(() => {
    if (!pannable || !center || !width) return;
    setCenterPx(project(center, zoom));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerKey, width]);

  const onCenterChangeRef = useRef(onCenterChange);
  onCenterChangeRef.current = onCenterChange;
  const stateRef = useRef({ centerPx, zoom });
  stateRef.current = { centerPx, zoom };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => pannable,
        onStartShouldSetPanResponderCapture: () => pannable,
        onMoveShouldSetPanResponderCapture: () => pannable,
        onMoveShouldSetPanResponder: (_e, g) => pannable && (Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_e, g) => setDrag({ dx: g.dx, dy: g.dy }),
        onPanResponderRelease: (_e, g) => {
          const { centerPx: c, zoom: z } = stateRef.current;
          setDrag({ dx: 0, dy: 0 });
          if (!c) return;
          userMoved.current = true;
          const next = { x: c.x - g.dx, y: c.y - g.dy };
          setCenterPx(next);
          onCenterChangeRef.current?.(unproject(next, z));
        },
        onPanResponderTerminate: () => setDrag({ dx: 0, dy: 0 }),
      }),
    [pannable],
  );

  const changeZoom = (delta: number) => {
    const nz = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
    if (nz === zoom || !centerPx) return;
    const f = 2 ** (nz - zoom);
    userMoved.current = true;
    setCenterPx({ x: centerPx.x * f, y: centerPx.y * f });
    setZoom(nz);
  };

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  const origin = centerPx ? { x: centerPx.x - drag.dx - width / 2, y: centerPx.y - drag.dy - height / 2 } : null;
  const template = tileUrlTemplate(dark);
  const tiles = origin && width ? visibleTiles(origin, width, height, zoom) : [];
  const toScreen = (p: LatLng) => {
    const w = project(p, zoom);
    return { x: w.x - (origin?.x ?? 0), y: w.y - (origin?.y ?? 0) };
  };

  // Polyline as thin rotated bars (keeps it dependency-free).
  const segments = useMemo(() => {
    if (!origin || !path || path.length < 2) return [];
    const step = Math.max(1, Math.floor(path.length / 150));
    const pts = path.filter((_, i) => i % step === 0 || i === path.length - 1).map(toScreen);
    const out: { left: number; top: number; len: number; angle: number }[] = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 0.5) continue;
      out.push({ left: (a.x + b.x) / 2 - len / 2, top: (a.y + b.y) / 2 - 2, len, angle: Math.atan2(b.y - a.y, b.x - a.x) });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, origin?.x, origin?.y, zoom]);

  return (
    <View style={[styles.root, { height, backgroundColor: dark ? "#1f2937" : "#e5e7eb" }]} onLayout={onLayout} {...responder.panHandlers}>
      {/* Layout is forced LTR so map pixels are never mirrored by the RTL UI. */}
      <View style={[StyleSheet.absoluteFill, { direction: "ltr" }]} pointerEvents="none">
        {tiles.map((t) => (
          <Image
            key={`${zoom}/${t.x}/${t.y}/${t.left}`}
            source={{ uri: template.replace("{z}", String(zoom)).replace("{x}", String(t.x)).replace("{y}", String(t.y)) }}
            style={{ position: "absolute", [X_KEY]: t.left, top: t.top, width: TILE, height: TILE }}
            fadeDuration={0}
          />
        ))}
        {segments.map((s, i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              [X_KEY]: s.left,
              top: s.top,
              width: s.len,
              height: 4,
              borderRadius: 2,
              backgroundColor: "#1D4ED8",
              opacity: dashed && i % 2 === 1 ? 0.25 : 0.9,
              transform: [{ rotate: `${s.angle}rad` }],
            }}
          />
        ))}
        {origin &&
          markers.map((m) => {
            const p = toScreen(m.coord);
            return (
              <View key={m.id} style={[styles.marker, { [X_KEY]: p.x - 16, top: p.y - 16, backgroundColor: m.color }]}>
                <MaterialCommunityIcons name={m.icon} size={18} color="#fff" />
              </View>
            );
          })}
      </View>

      {showZoom && (
        <View style={styles.zoom}>
          <Pressable onPress={() => changeZoom(1)} style={styles.zoomBtn} accessibilityRole="button" accessibilityLabel="تكبير">
            <MaterialCommunityIcons name="plus" size={18} color="#111827" />
          </Pressable>
          <View style={{ height: 1, backgroundColor: "#e5e7eb" }} />
          <Pressable onPress={() => changeZoom(-1)} style={styles.zoomBtn} accessibilityRole="button" accessibilityLabel="تصغير">
            <MaterialCommunityIcons name="minus" size={18} color="#111827" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

export const TileMap = memo(TileMapBase);

const styles = StyleSheet.create({
  root: { width: "100%", overflow: "hidden" },
  marker: {
    position: "absolute",
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  zoom: { position: "absolute", top: 8, right: 8, backgroundColor: "#fff", borderRadius: 10, overflow: "hidden", elevation: 3 },
  zoomBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});
