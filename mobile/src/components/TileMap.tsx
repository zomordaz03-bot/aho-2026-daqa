import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Animated, AppState, Easing, I18nManager, Text, PanResponder, Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@/components/Icon";
import { tileUrlTemplate, refreshTileTemplate, mapHeaders, tileAttribution } from "@/lib/maps";
import { auth, renewSavedSession } from "@/lib/api";
import { Button, ActivityIndicator, useTheme } from "react-native-paper";
import Svg, { Path, Circle, Rect, Polyline } from "react-native-svg";
import type { Zone } from "@/lib/types";
import { isOpenZone } from "@/lib/service-coverage";
import { SERVICE_OPEN, SERVICE_CLOSED, BRAND } from "@/lib/theme";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  TILE,
  centerOf,
  fitZoom,
  project,
  unproject,
  visibleTiles,
  surroundingTiles,
  type LatLng,
  type Px,
} from "@/lib/tile-math";

// Android swaps left/right for absolute views when the app is forced RTL
// (even inside direction:"ltr"), which mirrored tiles and reversed panning.
// Writing "right" there gets swapped back to a real left offset.
const X_KEY: "left" | "right" = Platform.OS === "android" && I18nManager.isRTL ? "right" : "left";

export type MapMarker = {
  id: string;
  coord: LatLng;
  color: string;
  icon: string;
  label?: string;
  size?: number;
  /** dot: round badge (default) · pin: map pin with the store logo/icon, tip on the point · rider: live courier badge with a pulse. */
  variant?: "dot" | "pin" | "rider";
  /** Logo shown inside a pin. */
  image?: string;
};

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
  serviceZones,
  showRecenter = false,
  onPress,
  bottomInset = 0,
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
  serviceZones?: Zone[];
  /** Show a "back to the order" button once the user pans or zooms away. */
  showRecenter?: boolean;
  /** Tap on a non-pannable map (e.g. open it full screen). */
  onPress?: () => void;
  /** Space covered by a sheet at the bottom: framing keeps points above it. */
  bottomInset?: number;
}) {
  const c = useTheme().colors;
  const [tileStates, setTileStates] = useState<Record<string, "loaded" | "failed">>({});
  const [retryEpoch, setRetryEpoch] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(initialZoom);
  const [centerPx, setCenterPx] = useState<Px | null>(null);
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  // Live two-finger pinch scale; snapped to a whole zoom level on release.
  const [pinch, setPinch] = useState(1);
  const pinchRef = useRef<{ start: number; scale: number; focus: Px } | null>(null);
  const userMoved = useRef(false);
  const [moved, setMoved] = useState(false);
  const [fitEpoch, setFitEpoch] = useState(0);
  const markMoved = useCallback(() => { userMoved.current = true; setMoved(true); }, []);
  const lastTap = useRef(0);

  const fitKey = (fit ?? []).map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join("|");
  const centerKey = center ? `${center.lat.toFixed(6)},${center.lng.toFixed(6)}` : "";

  // Frame the content whenever it changes (unless the user is exploring).
  useEffect(() => {
    if (!width || userMoved.current) return;
    const pts = fit && fit.length ? fit : center ? [center] : [];
    if (!pts.length) return;
    const usable = Math.max(120, height - bottomInset);
    const z = pts.length > 1 ? fitZoom(pts, width, usable, 64) : initialZoom;
    const mid = centerOf(pts, z);
    // Shift down by half the covered area so the points sit in the visible part.
    setZoom(z);
    setCenterPx({ x: mid.x, y: mid.y + bottomInset / 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, bottomInset, fitKey, fitEpoch, pannable ? "" : centerKey]);

  // Picker mode: follow external centre changes (e.g. "use my location").
  useEffect(() => {
    if (!pannable || !center || !width) return;
    setCenterPx(project(center, zoom));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerKey, width]);

  const onCenterChangeRef = useRef(onCenterChange);
  onCenterChangeRef.current = onCenterChange;
  const stateRef = useRef({ centerPx, zoom, width, height });
  stateRef.current = { centerPx, zoom, width, height };
  const onPressRef = useRef(onPress);
  onPressRef.current = onPress;

  /** Zoom by whole levels keeping the world point under `focus` (view px) still. */
  const zoomAt = (z: number, c: Px, nz: number, focus: Px | null) => {
    const { width: w, height: h } = stateRef.current;
    const f = 2 ** (nz - z);
    const fx = focus ? focus.x - w / 2 : 0;
    const fy = focus ? focus.y - h / 2 : 0;
    // World point under the focus stays under it after scaling.
    return { x: (c.x + fx) * f - fx, y: (c.y + fy) * f - fy };
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        // No start-capture: taps must reach the +/- buttons first.
        onStartShouldSetPanResponder: () => pannable || Boolean(onPressRef.current),
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponderCapture: (e, g) =>
          pannable && (e.nativeEvent.touches.length >= 2 || Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3),
        onMoveShouldSetPanResponder: (e, g) =>
          pannable && (e.nativeEvent.touches.length >= 2 || Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3),
        onPanResponderTerminationRequest: () => !pannable,
        onPanResponderGrant: () => {
          pinchRef.current = null;
        },
        onPanResponderMove: (e, g) => {
          if (!pannable) return;
          const t = e.nativeEvent.touches;
          if (t.length >= 2) {
            const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
            const focus = { x: (t[0].locationX + t[1].locationX) / 2, y: (t[0].locationY + t[1].locationY) / 2 };
            if (!pinchRef.current) {
              pinchRef.current = { start: d || 1, scale: 1, focus };
              setDrag({ dx: 0, dy: 0 });
            }
            const sc = Math.max(0.25, Math.min(4, d / pinchRef.current.start));
            pinchRef.current.scale = sc;
            setPinch(sc);
            return;
          }
          if (!pinchRef.current) setDrag({ dx: g.dx, dy: g.dy });
        },
        onPanResponderRelease: (e, g) => {
          const { centerPx: c, zoom: z } = stateRef.current;
          setDrag({ dx: 0, dy: 0 });
          const tap = Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6 && !pinchRef.current;
          if (!pannable) {
            if (tap) onPressRef.current?.();
            return;
          }
          if (!c) return;
          const p = pinchRef.current;
          pinchRef.current = null;
          if (tap) {
            // Double tap zooms in on the tapped point.
            const now = Date.now();
            if (now - lastTap.current < 300) {
              lastTap.current = 0;
              const nz = Math.min(MAX_ZOOM, z + 1);
              if (nz === z) return;
              const next = zoomAt(z, c, nz, { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY });
              markMoved();
              setCenterPx(next);
              setZoom(nz);
              onCenterChangeRef.current?.(unproject(next, nz));
            } else lastTap.current = now;
            return;
          }
          markMoved();
          if (p) {
            setPinch(1);
            const levels = Math.log2(p.scale);
            // A clear pinch always moves at least one level.
            const step = Math.abs(levels) < 0.2 ? 0 : Math.sign(levels) * Math.max(1, Math.round(Math.abs(levels)));
            const nz = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + step));
            if (nz === z) return;
            const next = zoomAt(z, c, nz, p.focus);
            setCenterPx(next);
            setZoom(nz);
            onCenterChangeRef.current?.(unproject(next, nz));
            return;
          }
          const next = { x: c.x - g.dx, y: c.y - g.dy };
          setCenterPx(next);
          onCenterChangeRef.current?.(unproject(next, z));
        },
        onPanResponderTerminate: () => {
          pinchRef.current = null;
          setPinch(1);
          setDrag({ dx: 0, dy: 0 });
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pannable],
  );

  const changeZoom = (delta: number) => {
    const nz = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
    if (nz === zoom || !centerPx) return;
    const f = 2 ** (nz - zoom);
    markMoved();
    setCenterPx({ x: centerPx.x * f, y: centerPx.y * f });
    setZoom(nz);
  };

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  const origin = centerPx ? { x: centerPx.x - drag.dx - width / 2, y: centerPx.y - drag.dy - height / 2 } : null;
  const [template, setTemplate] = useState(() => tileUrlTemplate(dark));
  const [attribution, setAttribution] = useState(() => tileAttribution(dark));
  useEffect(() => {
    let active = true;
    setTemplate(tileUrlTemplate(dark));
    const refresh = () => { void refreshTileTemplate(dark).then(value => { if (active) { setTemplate(value); setAttribution(tileAttribution(dark)); } }); };
    refresh();
    const listener = AppState.addEventListener("change", state => { if (state === "active") refresh(); });
    const timer = setInterval(() => { if (AppState.currentState === "active") refresh(); }, 60000);
    return () => { active = false; listener.remove(); clearInterval(timer); };
  }, [dark]);
  const tiles = origin && width ? visibleTiles(origin, width, height, zoom) : [];
  const prefetchKey = centerPx ? `${zoom}/${Math.floor(centerPx.x / TILE)}/${Math.floor(centerPx.y / TILE)}/${width}/${height}/${dark}` : "";
  useEffect(() => {
    if (!centerPx || !width) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      const around = surroundingTiles({ x: centerPx.x - width / 2, y: centerPx.y - height / 2 }, width, height, zoom);
      void (async () => {
        // Three at a time, after visible images have had time to start.
        for (let i = 0; i < around.length && !cancelled; i += 3) {
          await Promise.all(around.slice(i, i + 3).map(t => Image.prefetch(
            template.replace("{z}", String(zoom)).replace("{x}", String(t.x)).replace("{y}", String(t.y)),
            { cachePolicy: "memory-disk", headers: mapHeaders() },
          ).catch(() => false)));
        }
      })();
    }, 350);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [prefetchKey, template]);
  const tileKey = (x: number, y: number) => `${template}/${zoom}/${x}/${y}/${retryEpoch}`;
  const anyLoaded = tiles.some(t => tileStates[tileKey(t.x, t.y)] === "loaded");
  const allFailed = tiles.length > 0 && tiles.every(t => tileStates[tileKey(t.x, t.y)] === "failed");
  const retryTiles = async () => {
    setRetrying(true);
    try { await renewSavedSession(); } finally { setTileStates({}); setRetryEpoch(n => n + 1); setRetrying(false); }
  };
  const toScreen = (p: LatLng) => {
    const w = project(p, zoom);
    return { x: w.x - (origin?.x ?? 0), y: w.y - (origin?.y ?? 0) };
  };

  // Route drawn as one smooth SVG line with a white casing (like the big delivery apps).
  const routePoints = useMemo(() => {
    if (!origin || !path || path.length < 2) return "";
    const step = Math.max(1, Math.floor(path.length / 300));
    return path
      .filter((_, i) => i % step === 0 || i === path.length - 1)
      .map(toScreen)
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, origin?.x, origin?.y, zoom]);

  // While pinching, scale around the fingers rather than the view centre.
  const focus = pinchRef.current?.focus;
  const pinchShift = focus && pinch !== 1 ? { x: (1 - pinch) * (focus.x - width / 2), y: (1 - pinch) * (focus.y - height / 2) } : { x: 0, y: 0 };

  return (
    <View style={[styles.root, { height, backgroundColor: c.surfaceVariant }]} onLayout={onLayout} {...responder.panHandlers}>
      <Text pointerEvents="none" style={styles.attribution}>{attribution}</Text>
      {/* Layout is forced LTR so map pixels are never mirrored by the RTL UI. */}
      <View style={[StyleSheet.absoluteFill, { direction: "ltr", transform: [{ translateX: pinchShift.x }, { translateY: pinchShift.y }, { scale: pinch }] }]} pointerEvents="none">
        {tiles.map((t) => (
          <MapTile
            key={tileKey(t.x, t.y)}
            onStatus={status => { const key = tileKey(t.x, t.y); setTileStates(previous => previous[key] === status ? previous : { ...previous, [key]: status }); }}
            uri={template.replace("{z}", String(zoom)).replace("{x}", String(t.x)).replace("{y}", String(t.y))}
            style={{ position: "absolute", [X_KEY]: t.left, top: t.top, width: TILE, height: TILE }}
          />
        ))}
        {origin && serviceZones && width > 0 && (
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Rect width={width} height={height} fill={SERVICE_CLOSED} fillOpacity={0.2} />
            {serviceZones.filter(isOpenZone).map((zone) => {
              if (zone.boundary?.type === "Polygon") {
                const d = zone.boundary.coordinates.map((ring) => ring.map(([lng, lat], i) => {
                  const p = toScreen({ lat, lng });
                  return `${i === 0 ? "M" : "L"}${p.x},${p.y}`;
                }).join(" ") + " Z").join(" ");
                return <Path key={zone._id} d={d} fillRule="evenodd" fill={SERVICE_OPEN} fillOpacity={0.45} stroke={SERVICE_OPEN} strokeWidth={2} />;
              }
              if (typeof zone.lat !== "number" || typeof zone.lng !== "number" || !zone.radiusKm) return null;
              const p = toScreen({ lat: zone.lat, lng: zone.lng });
              const metersPerPixel = 156543.03392 * Math.cos(zone.lat * Math.PI / 180) / 2 ** zoom;
              return <Circle key={zone._id} cx={p.x} cy={p.y} r={zone.radiusKm * 1000 / metersPerPixel} fill={SERVICE_OPEN} fillOpacity={0.45} stroke={SERVICE_OPEN} strokeWidth={2} />;
            })}
          </Svg>
        )}
        {!!routePoints && width > 0 && (
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Polyline points={routePoints} fill="none" stroke="#ffffff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
            <Polyline points={routePoints} fill="none" stroke={BRAND} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? "2 10" : undefined} />
          </Svg>
        )}
        {origin &&
          markers.map((m) => {
            const p = toScreen(m.coord);
            if (m.variant === "pin") return <PinMarker key={m.id} marker={m} x={p.x} y={p.y} />;
            if (m.variant === "rider") return <RiderMarker key={m.id} marker={m} x={p.x} y={p.y} />;
            const size = m.size ?? 32;
            return (
              <View key={m.id} style={[styles.marker, { [X_KEY]: p.x - size / 2, top: p.y - size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: m.color }]}>
                <MaterialCommunityIcons name={m.icon} size={size > 32 ? 28 : 18} color="#fff" />
              </View>
            );
          })}
      </View>

      {tiles.length > 0 && !anyLoaded && <View pointerEvents={allFailed ? "auto" : "none"} style={[styles.tileMessage, { backgroundColor: c.surface }]}>
        {allFailed ? <><Text style={{ color: c.onSurface }}>تعذر تحميل الخريطة</Text><Button icon="refresh" loading={retrying} disabled={retrying} onPress={() => { void retryTiles(); }}>إعادة المحاولة</Button></> : <ActivityIndicator color={c.primary} />}
      </View>}
      {showRecenter && moved && (
        <Pressable
          onPress={() => { userMoved.current = false; setMoved(false); setFitEpoch((n) => n + 1); }}
          style={[styles.recenter, { bottom: bottomInset + 16 }]}
          accessibilityRole="button"
          accessibilityLabel="رجوع لمكان الطلب"
        >
          <MaterialCommunityIcons name="crosshairs-gps" size={22} color="#111827" />
        </Pressable>
      )}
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
  tileMessage: { position: "absolute", top: 12, alignSelf: "center", zIndex: 4, borderRadius: 8, padding: 8, alignItems: "center", flexDirection: "row", gap: 8 },
  attribution: { position: "absolute", bottom: 4, left: 6, zIndex: 3, fontSize: 9, color: "#334155", backgroundColor: "rgba(255,255,255,0.75)", paddingHorizontal: 4, borderRadius: 4 },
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
  recenter: { position: "absolute", left: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", elevation: 4, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, zIndex: 5 },
  pinWrap: { position: "absolute", alignItems: "center" },
  pinHead: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "#fff", elevation: 4 },
  pinTip: { width: 0, height: 0, marginTop: -2, borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 11, borderLeftColor: "transparent", borderRightColor: "transparent" },
  pinLabel: { marginTop: 4, maxWidth: 150, backgroundColor: "rgba(17,24,39,0.92)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  pinLabelText: { color: "#fff", fontSize: 12, fontWeight: "800", textAlign: "center" },
  riderPulse: { position: "absolute", width: 64, height: 64, borderRadius: 32 },
  riderBadge: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", borderWidth: 3, alignItems: "center", justifyContent: "center", elevation: 5 },
  zoom: { position: "absolute", top: 8, end: 8, backgroundColor: "#fff", borderRadius: 10, overflow: "hidden", elevation: 3 },
  zoomBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});


/** Keep the same provider and reuse decoded/disk images while panning. */
function MapTile({ uri, style, onStatus }: { uri: string; style: object; onStatus: (status: "loaded" | "failed") => void }) {
  const token = useSyncExternalStore(auth.subscribe, () => auth.get()?.accessToken ?? "", () => "");
  const [attempt, setAttempt] = useState(0);
  const triedRenewal = useRef(false);
  return (
    <Image
      key={`${token}/${attempt}`}
      source={{ uri, headers: token ? { Authorization: `Bearer ${token}` } : {} }}
      onLoad={() => onStatus("loaded")}
      onError={() => {
        if (!triedRenewal.current) {
          triedRenewal.current = true;
          void renewSavedSession().finally(() => setAttempt(n => n + 1));
        } else onStatus("failed");
      }}
      style={style}
      cachePolicy="memory-disk"
      recyclingKey={uri}
      contentFit="fill"
      transition={0}
    />
  );
}


const PIN_W = 150;
/** Map pin: logo or icon in a white disc, tip exactly on the point, optional dark name tag underneath. */
function PinMarker({ marker, x, y }: { marker: MapMarker; x: number; y: number }) {
  const head = 46;
  const tip = 9;
  return (
    <View style={[styles.pinWrap, { [X_KEY]: x - PIN_W / 2, top: y - head - tip, width: PIN_W }]}>
      <View style={[styles.pinHead, { borderColor: marker.color }]}>
        {marker.image ? (
          <Image source={{ uri: marker.image }} style={{ width: 40, height: 40, borderRadius: 20 }} contentFit="cover" cachePolicy="memory-disk" transition={0} />
        ) : (
          <MaterialCommunityIcons name={marker.icon} size={24} color={marker.color} />
        )}
      </View>
      <View style={[styles.pinTip, { borderTopColor: marker.color }]} />
      {!!marker.label && (
        <View style={styles.pinLabel}>
          <Text numberOfLines={1} style={styles.pinLabelText}>{marker.label}</Text>
        </View>
      )}
    </View>
  );
}

/** Courier: white badge with the bike, centred on the live point, with a soft pulse while moving. */
function RiderMarker({ marker, x, y }: { marker: MapMarker; x: number; y: number }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View style={{ position: "absolute", [X_KEY]: x - 32, top: y - 32, width: 64, height: 64, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={[styles.riderPulse, { backgroundColor: marker.color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.25] }) }] }]}
      />
      <View style={[styles.riderBadge, { borderColor: marker.color }]}>
        <MaterialCommunityIcons name={marker.icon} size={24} color={marker.color} />
      </View>
    </View>
  );
}
