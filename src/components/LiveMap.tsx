import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { tileTemplate, type LatLng } from "@/lib/maps";

interface Props {
  destination?: LatLng | null;
  rider?: LatLng | null;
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
        tileSize: 512,
        attribution: "© Mapbox © OpenStreetMap",
      },
    },
    layers: [{ id: "base", type: "raster", source: "base" }],
  };
}

function marker(color: string, label: string) {
  const el = document.createElement("div");
  el.setAttribute("aria-label", label);
  el.style.cssText = `width:22px;height:22px;border-radius:50%;border:3px solid #fff;background:${color};box-shadow:0 2px 6px rgba(0,0,0,.35)`;
  return el;
}

/**
 * Live courier map (Mapbox tiles proxied same-origin, rendered with MapLibre).
 * Renders nothing until at least one coordinate is known.
 */
export function LiveMap({ destination, rider, route = [], className }: Props) {
  const holder = useRef<HTMLDivElement | null>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const destMarker = useRef<maplibregl.Marker | null>(null);
  const riderMarker = useRef<maplibregl.Marker | null>(null);

  const center = rider ?? destination ?? null;

  useEffect(() => {
    if (!holder.current || map.current || !center) return;
    const m = new maplibregl.Map({
      container: holder.current,
      style: styleSpec(),
      center: [center.lng, center.lat],
      zoom: 13,
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      destMarker.current = null;
      riderMarker.current = null;
    };
  }, [center]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;

    const apply = () => {
      if (destination) {
        const pos: [number, number] = [destination.lng, destination.lat];
        if (destMarker.current) destMarker.current.setLngLat(pos);
        else
          destMarker.current = new maplibregl.Marker({
            element: marker("hsl(var(--primary, 221 83% 53%))", "عنوان التوصيل"),
          })
            .setLngLat(pos)
            .addTo(m);
      }
      if (rider) {
        const pos: [number, number] = [rider.lng, rider.lat];
        if (riderMarker.current) riderMarker.current.setLngLat(pos);
        else
          riderMarker.current = new maplibregl.Marker({ element: marker("#F59E0B", "الكابتن") })
            .setLngLat(pos)
            .addTo(m);
      }

      const line = route.length > 1 ? route : rider && destination ? [rider, destination] : [];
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

      const pts = [...line, ...(rider ? [rider] : []), ...(destination ? [destination] : [])];
      if (pts.length > 1) {
        const b = new maplibregl.LngLatBounds();
        pts.forEach((p) => b.extend([p.lng, p.lat]));
        m.fitBounds(b, { padding: 48, maxZoom: 15, duration: 600 });
      }
    };

    if (m.isStyleLoaded()) apply();
    else m.once("load", apply);
  }, [destination, rider, route]);

  if (!center) return null;

  return (
    <div
      ref={holder}
      className={className ?? "mt-3 h-52 w-full overflow-hidden rounded-2xl border border-border"}
      dir="ltr"
    />
  );
}
