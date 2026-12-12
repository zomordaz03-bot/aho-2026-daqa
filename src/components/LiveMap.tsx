import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { tileTemplate, refreshTileTemplate, mapHeaders, type LatLng } from "@/lib/maps";

interface Props {
  destination?: LatLng | null;
  rider?: LatLng | null;
  origin?: LatLng | null;
  route?: LatLng[];
  className?: string;
}

function styleSpec(): maplibregl.StyleSpecification {
  const dark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  return {
    version: 8,
    sources: {
      base: {
        type: "raster",
        tiles: [tileTemplate(dark ? "dark" : "light")],
        tileSize: 256,
        attribution: "© Mapbox © OpenStreetMap",
      },
    },
    layers: [{ id: "base", type: "raster", source: "base" }],
  };
}

function marker(color: string, label: string, glyph = "") {
  const el = document.createElement("div");
  el.setAttribute("aria-label", label);
  el.style.cssText = `width:30px;height:30px;border-radius:50%;border:3px solid #fff;background:${color};box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:15px;line-height:1`;
  el.textContent = glyph;
  return el;
}

function riderEl() {
  const el = document.createElement("div");
  el.setAttribute("aria-label", "الكابتن");
  el.style.cssText = "position:relative;width:40px;height:40px";
  el.innerHTML =
    '<span style="position:absolute;inset:0;border-radius:50%;background:rgba(245,158,11,.35);animation:aho-pulse 1.6s ease-out infinite"></span>' +
    '<span style="position:absolute;inset:5px;border-radius:50%;background:#F59E0B;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font-size:16px">🛵</span>';
  if (!document.getElementById("aho-pulse-style")) {
    const st = document.createElement("style");
    st.id = "aho-pulse-style";
    st.textContent = "@keyframes aho-pulse{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.6);opacity:0}}";
    document.head.appendChild(st);
  }
  return el;
}

/** Glides a marker to its new position instead of jumping (Uber-style). */
const glideRafs = new WeakMap<maplibregl.Marker, number>();
function glide(mk: maplibregl.Marker, to: [number, number], ms = 1200) {
  const prev = glideRafs.get(mk);
  if (prev != null) cancelAnimationFrame(prev);
  const from = mk.getLngLat();
  const start = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - start) / ms);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    mk.setLngLat([from.lng + (to[0] - from.lng) * e, from.lat + (to[1] - from.lat) * e]);
    if (k < 1) glideRafs.set(mk, requestAnimationFrame(step));
    else glideRafs.delete(mk);
  };
  glideRafs.set(mk, requestAnimationFrame(step));
}

/**
 * Live courier map (Mapbox tiles proxied same-origin, rendered with MapLibre).
 * Renders nothing until at least one coordinate is known.
 */
export function LiveMap({ destination, rider, origin, route = [], className }: Props) {
  const [failed, setFailed] = useState(false);
  const holder = useRef<HTMLDivElement | null>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const destMarker = useRef<maplibregl.Marker | null>(null);
  const riderMarker = useRef<maplibregl.Marker | null>(null);
  const originMarker = useRef<maplibregl.Marker | null>(null);

  const center = rider ?? origin ?? destination ?? null;
  const centerRef = useRef(center);
  centerRef.current = center;
  const hasCenter = Boolean(center);

  useEffect(() => {
    const center = centerRef.current;
    if (!holder.current || map.current || !center) return;
    let m: maplibregl.Map;
    let cleanupConfig = () => {};
    let canvas: HTMLCanvasElement | null = null;
    let onContextLost: ((e: Event) => void) | null = null;
    try {
    m = new maplibregl.Map({
      container: holder.current,
      style: styleSpec(),
      transformRequest: (url) => {
        const target = new URL(url, window.location.origin);
        return { url, headers: target.origin === window.location.origin && target.pathname.startsWith("/api/public/maps/") ? mapHeaders() : {} };
      },
      center: [center.lng, center.lat],
      zoom: 13,
      attributionControl: { compact: true },
      // Keep the WebGL context light so Android WebViews don't kill it.
      maxTileCacheSize: 60,
      fadeDuration: 0,
      refreshExpiredTiles: false,
    });
    // A lost WebGL context must not take the whole app down: prevent the
    // default (which crashes the renderer) and let MapLibre restore it.
    canvas = m.getCanvas();
    onContextLost = (e: Event) => e.preventDefault();
    canvas.addEventListener("webglcontextlost", onContextLost);
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    map.current = m;
    const theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    const refresh = () => {
      void refreshTileTemplate(theme).then(template => {
        if (map.current !== m) return;
        const apply = () => {
          if (map.current !== m) return;
          const source = m.getSource("base") as maplibregl.RasterTileSource | undefined;
          if (source?.tiles?.[0] !== template) source?.setTiles([template]);
        };
        if (m.isStyleLoaded()) apply(); else m.once("load", apply);
      });
    };
    refresh();
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 60000);
    cleanupConfig = () => { window.removeEventListener("focus", refresh); window.clearInterval(timer); };
    } catch {
      // WebGL unavailable on this device — render the static fallback.
      setFailed(true);
      return;
    }
    return () => {
      cleanupConfig();
      if (canvas && onContextLost) canvas.removeEventListener("webglcontextlost", onContextLost);
      m.remove();
      map.current = null;
      destMarker.current = null;
      riderMarker.current = null;
      originMarker.current = null;
    };
  }, [hasCenter]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;

    const apply = () => {
      // The map may have been torn down (or its GL context lost) between
      // renders — never let a map error crash the whole screen.
      if (map.current !== m) return;
      try {
      if (destination) {
        const pos: [number, number] = [destination.lng, destination.lat];
        if (destMarker.current) destMarker.current.setLngLat(pos);
        else
          destMarker.current = new maplibregl.Marker({
            element: marker("#1D4ED8", "عنوان التوصيل", "🏠"),
          })
            .setLngLat(pos)
            .addTo(m);
      }
      if (rider) {
        const pos: [number, number] = [rider.lng, rider.lat];
        if (riderMarker.current) glide(riderMarker.current, pos);
        else
          riderMarker.current = new maplibregl.Marker({ element: riderEl() })
            .setLngLat(pos)
            .addTo(m);
      }
      if (origin) {
        const pos: [number, number] = [origin.lng, origin.lat];
        if (originMarker.current) originMarker.current.setLngLat(pos);
        else
          originMarker.current = new maplibregl.Marker({ element: marker("#16A34A", "المتجر", "🏪") })
            .setLngLat(pos)
            .addTo(m);
      }

      const from = rider ?? origin;
      const line = route.length > 1 ? route : from && destination ? [from, destination] : [];
      const data = {
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: line.map((p) => [p.lng, p.lat]) },
      } as unknown as Parameters<maplibregl.GeoJSONSource["setData"]>[0];

      const src = m.getSource("route") as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(data);
      else if (line.length > 1) {
        m.addSource("route", { type: "geojson", data });
        m.addLayer({
          id: "route",
          type: "line",
          source: "route",
          paint: {
            "line-color": "#1D4ED8",
            "line-width": 4,
            "line-opacity": 0.85,
            "line-dasharray": route.length > 1 ? [1] : [2, 2],
          },
        });
      }

      const pts = [...line, ...(rider ? [rider] : []), ...(origin ? [origin] : []), ...(destination ? [destination] : [])];
      if (pts.length > 1) {
        const b = new maplibregl.LngLatBounds();
        pts.forEach((p) => b.extend([p.lng, p.lat]));
        m.fitBounds(b, { padding: 48, maxZoom: 15, duration: 600 });
      }
      } catch {
        // ignore transient map errors (context loss, mid-teardown updates)
      }
    };

    if (m.isStyleLoaded()) apply();
    else m.once("load", apply);
  }, [destination, rider, origin, route]);

  if (!center) return null;

  if (failed) {
    // Static fallback when the device can't run the live map.
    return (
      <div
        className={
          className ??
          "mt-3 flex h-64 w-full items-center justify-center rounded-2xl border border-border bg-muted/40"
        }
      >
        <p className="px-6 text-center text-xs text-muted-foreground">
          الخريطة الحيّة غير متاحة على هذا الجهاز — تابع حالة الطلب من القائمة بالأسفل
        </p>
      </div>
    );
  }

  return (
    <div
      ref={holder}
      className={className ?? "mt-3 h-64 w-full overflow-hidden rounded-2xl border border-border"}
      dir="ltr"
    />
  );
}
