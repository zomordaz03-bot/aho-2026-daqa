import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { tileTemplate, refreshTileTemplate, mapHeaders } from "@/lib/maps";
import type { Zone } from "@/lib/types";
import { circlePolygon } from "../../shared/zone-shape";
import { isOpenZone, zoneAtPoint } from "../../shared/service-coverage";

const OPEN = "#16A34A";
const CLOSED = "#DC2626";
type Point = { lat: number; lng: number };

/** Open delivery areas as GeoJSON: polygons as sent, circle zones as 64-point rings. */
export function zonesGeoJSON(zones: Zone[]): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const z of zones) {
    if (!isOpenZone(z)) continue;
    const geometry = z.boundary?.type === "Polygon"
      ? z.boundary
      : typeof z.lat === "number" && typeof z.lng === "number" && z.radiusKm
        ? circlePolygon(z.lat, z.lng, z.radiusKm)
        : null;
    if (geometry) features.push({ type: "Feature", properties: { id: z._id, name: z.nameAr }, geometry });
  }
  return { type: "FeatureCollection", features };
}

/**
 * Address picker: drag the map under the pin. Open delivery areas are green;
 * the pin turns red outside them. Same tiles as the live tracking map.
 */
export function ZoneMap({ zones, value, onPick, className }: {
  zones: Zone[];
  value: Point | null;
  onPick: (point: Point) => void;
  className?: string;
}) {
  const holder = useRef<HTMLDivElement | null>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const [failed, setFailed] = useState(false);
  const [center, setCenter] = useState<Point | null>(value);
  const fitted = useRef(false);

  useEffect(() => {
    if (!holder.current || map.current) return;
    const dark = document.documentElement.classList.contains("dark");
    const start = value ?? { lat: 31.13, lng: 31.95 };
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: holder.current,
        style: {
          version: 8,
          sources: { base: { type: "raster", tiles: [tileTemplate(dark ? "dark" : "light")], tileSize: 256 } },
          layers: [{ id: "base", type: "raster", source: "base" }],
        },
        transformRequest: (url) => {
          const target = new URL(url, window.location.origin);
          return { url, headers: target.origin === window.location.origin && target.pathname.startsWith("/api/public/maps/") ? mapHeaders() : {} };
        },
        center: [start.lng, start.lat],
        zoom: value ? 15 : 10,
        attributionControl: { compact: true },
        maxTileCacheSize: 60,
        fadeDuration: 0,
      });
    } catch {
      setFailed(true);
      return;
    }
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    m.on("load", () => {
      m.addSource("zones", { type: "geojson", data: zonesGeoJSON(zones) });
      m.addLayer({ id: "zones-fill", type: "fill", source: "zones", paint: { "fill-color": OPEN, "fill-opacity": 0.3 } });
      m.addLayer({ id: "zones-line", type: "line", source: "zones", paint: { "line-color": OPEN, "line-width": 2 } });
      void refreshTileTemplate(dark ? "dark" : "light").then((template) => {
        const source = m.getSource("base") as maplibregl.RasterTileSource | undefined;
        if (source?.tiles?.[0] !== template) source?.setTiles([template]);
      });
    });
    m.on("moveend", (e) => {
      const c = m.getCenter();
      const point = { lat: c.lat, lng: c.lng };
      setCenter(point);
      // Only a move the customer made picks a point (not our own fit or a jump).
      if ((e as { originalEvent?: unknown }).originalEvent) onPickRef.current(point);
    });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the green areas current, and frame them once when no point is chosen yet.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      const data = zonesGeoJSON(zones);
      (m.getSource("zones") as maplibregl.GeoJSONSource | undefined)?.setData(data);
      if (!value && !fitted.current && data.features.length) {
        const b = new maplibregl.LngLatBounds();
        for (const f of data.features) for (const [lng, lat] of (f.geometry as GeoJSON.Polygon).coordinates[0]!) b.extend([lng!, lat!]);
        m.fitBounds(b, { padding: 30, duration: 0, maxZoom: 14 });
        fitted.current = true;
      }
    };
    if (m.isStyleLoaded() && m.getSource("zones")) apply(); else m.once("idle", apply);
  }, [zones, value]);

  // Search result or "my location": move the map there.
  useEffect(() => {
    const m = map.current;
    if (!m || !value) return;
    const c = m.getCenter();
    if (Math.abs(c.lat - value.lat) > 1e-6 || Math.abs(c.lng - value.lng) > 1e-6) m.jumpTo({ center: [value.lng, value.lat], zoom: Math.max(m.getZoom(), 15) });
  }, [value]);

  if (failed) return null;
  const inside = center ? Boolean(zoneAtPoint(center, zones)) : true;
  return (
    <div className={className}>
      <div className="relative h-56 rounded-xl overflow-hidden border border-border">
        <div ref={holder} className="absolute inset-0" aria-label="خريطة تحديد العنوان" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full flex flex-col items-center">
          <span className="block w-7 h-7 rounded-full border-[3px] border-white shadow-lg" style={{ background: inside ? OPEN : CLOSED }} />
          <span className="block w-1 h-3 rounded-b" style={{ background: inside ? OPEN : CLOSED }} />
        </div>
      </div>
      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <span className="inline-block w-3 h-3 rounded-sm" style={{ background: OPEN, opacity: 0.6 }} />
        المناطق الخضرا متاح فيها التوصيل. حرّك الخريطة لحد ما الدبوس يبقى على عنوانك.
      </p>
    </div>
  );
}
