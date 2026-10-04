import { useEffect, useState } from "react";

/**
 * التقاط موقع العميل تلقائيًا أول ما يفتح التطبيق (بعد سماح المتصفح).
 * بنخزّن آخر موقع معروف في localStorage عشان نستخدمه في:
 * - تعبئة نموذج العنوان تلقائيًا (إحداثيات دقيقة بدل مركز المنطقة)
 * - اقتراح أقرب منطقة/محافظة للعميل
 */

export interface GeoPoint {
  lat: number;
  lng: number;
  /** وقت الالتقاط (ms) */
  at: number;
}

const KEY = "aho_geo";
const ASKED_KEY = "aho_geo_asked";
/** نعتبر الموقع "طازج" لمدة 24 ساعة */
const FRESH_MS = 24 * 60 * 60 * 1000;

export function getStoredLocation(): GeoPoint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as GeoPoint;
    if (typeof p?.lat !== "number" || typeof p?.lng !== "number") return null;
    return p;
  } catch {
    return null;
  }
}

export function storeLocation(lat: number, lng: number) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ lat, lng, at: Date.now() }));
  } catch {
    /* ignore */
  }
}

function captureOnce(): Promise<GeoPoint | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: GeoPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          at: Date.now(),
        };
        storeLocation(p.lat, p.lng);
        resolve(p);
      },
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

/**
 * يلتقط موقع العميل مرة واحدة عند فتح التطبيق:
 * - لو الصلاحية متاحة مسبقًا → يلتقط بهدوء من غير ما يسأل.
 * - لو لسه متسألش → يسأل مرة واحدة بس (مش كل مرة يفتح فيها).
 * - لو مرفوضة → ميعملش حاجة.
 * يرجع آخر موقع معروف (المخزّن أو الملتقط حاليًا).
 */
export function useAutoLocation(): GeoPoint | null {
  const [point, setPoint] = useState<GeoPoint | null>(() => getStoredLocation());

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const stored = getStoredLocation();
      // لو عندنا موقع طازج متجددش — مفيش داعي نسأل تاني
      if (stored && Date.now() - stored.at < FRESH_MS) {
        if (!cancelled) setPoint(stored);
        return;
      }

      let state: PermissionState | "unknown" = "unknown";
      try {
        if (navigator.permissions?.query) {
          const status = await navigator.permissions.query({
            name: "geolocation" as PermissionName,
          });
          state = status.state;
        }
      } catch {
        /* بعض المتصفحات مش بتدعم الاستعلام — هنحاول عادي */
      }

      if (state === "denied") return;
      // لو "prompt" نسأل مرة واحدة بس في عمر التطبيق
      if (state === "prompt" && window.localStorage.getItem(ASKED_KEY)) return;
      if (state === "prompt") window.localStorage.setItem(ASKED_KEY, "1");

      const p = await captureOnce();
      if (!cancelled && p) setPoint(p);
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  return point;
}

/** أقرب منطقة لإحداثيات معيّنة (من قائمة مناطق فيها إحداثيات) */
export function nearestZoneId(
  lat: number,
  lng: number,
  zones: Array<{ _id: string; lat?: number; lng?: number }>,
): string | null {
  let best: string | null = null;
  let bestD = Infinity;
  for (const z of zones) {
    if (typeof z.lat !== "number" || typeof z.lng !== "number") continue;
    const dLat = z.lat - lat;
    const dLng = z.lng - lng;
    const d = dLat * dLat + dLng * dLng;
    if (d < bestD) {
      bestD = d;
      best = z._id;
    }
  }
  return best;
}
