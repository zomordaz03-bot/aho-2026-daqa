import { useEffect, useSyncExternalStore } from "react";
import * as Location from "expo-location";
import { getJSON, setJSON, onAccountChange, accountGeneration } from "./storage";
import { zonesRepo } from "./repository";
import { zoneAtPoint } from "./service-coverage";
import { governorateFromRegion } from "./egypt-governorates";
import { createLogger } from "./logger";

/**
 * Customer location captured automatically when the app opens. Shown at the
 * top of home ("التوصيل إلى …") and used to prefill a new address.
 */
export type DetectedLocation = {
  lat: number;
  lng: number;
  zoneId?: string;
  zoneName?: string;
  governorateAr?: string;
  /** Street / district from the phone's geocoder, when available. */
  street?: string;
  at: number;
};

const KEY = "geo.detected.v1";
const logger = createLogger("geo");
const listeners = new Set<() => void>();
let current: DetectedLocation | null = getJSON<DetectedLocation>(KEY);
let running: Promise<DetectedLocation | null> | null = null;
onAccountChange(() => { current = null; listeners.forEach((listener) => listener()); });

function save(next: DetectedLocation) {
  current = next;
  setJSON(KEY, next);
  listeners.forEach((l) => l());
}

export function getDetectedLocation() {
  return current;
}

/** Asks for permission (once), reads GPS and resolves the nearest area. Never throws. */
export function detectLocation(requestPermission = false): Promise<DetectedLocation | null> {
  if (running) return requestPermission ? running.then(() => detectLocation(true)) : running;
  const generation = accountGeneration();
  running = (async () => {
    try {
      const perm = requestPermission ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
      if (perm.status !== "granted") return requestPermission ? null : current;
      const last = await Location.getLastKnownPositionAsync().catch(() => null);
      const pos =
        (await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: requestPermission ? Location.Accuracy.High : Location.Accuracy.Balanced }),
          new Promise<null>((r) => setTimeout(() => r(null), 12_000)),
        ]).catch(() => null)) ?? (requestPermission ? null : last);
      if (!pos) return requestPermission ? null : current;
      const { latitude: lat, longitude: lng } = pos.coords;

      const zones = await zonesRepo.list().catch(() => []);
      const zone = zoneAtPoint({ lat, lng }, zones);

      let street: string | undefined;
      let governorateAr: string | undefined;
      try {
        const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        street = [place?.street, place?.district ?? place?.subregion].filter(Boolean).join("، ") || undefined;
        governorateAr = governorateFromRegion(place?.region);
      } catch {
        /* geocoder unavailable on some devices — area name is enough */
      }

      const next: DetectedLocation = {
        lat,
        lng,
        zoneId: zone?._id,
        zoneName: zone?.nameAr,
        // Server zones are the source of truth; the geocoder only names places outside them.
        governorateAr: zone?.governorateAr ?? governorateAr,
        street,
        at: Date.now(),
      };
      if (generation !== accountGeneration()) return null;
      save(next);
      return next;
    } catch (e) {
      logger.warn("location detection failed", { message: String(e) });
      return requestPermission ? null : current;
    } finally {
      running = null;
    }
  })();
  return running;
}

export function useDetectedLocation() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}

/** Mounted once in the root layout: detect on app open. */
export function LocationBootstrap() {
  useEffect(() => {
    const t = setTimeout(() => void detectLocation(), 1500);
    return () => clearTimeout(t);
  }, []);
  return null;
}

/**
 * Builds the delivery address text from a map point — customers never type it.
 * Falls back to the area/governorate name when the phone has no geocoder.
 */
export async function addressFromPoint(
  lat: number,
  lng: number,
  zone?: { nameAr?: string; governorateAr?: string } | null,
): Promise<string> {
  let street = "";
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    street = [place?.streetNumber, place?.street, place?.district ?? place?.subregion, place?.city]
      .filter(Boolean)
      .join("، ");
  } catch {
    /* geocoder unavailable */
  }
  const area = [zone?.nameAr, zone?.governorateAr].filter(Boolean).join("، ");
  const text = [street, area].filter(Boolean).join(" — ") || `موقع على الخريطة ${lat.toFixed(5)}، ${lng.toFixed(5)}`;
  const full = text.length >= 8 ? text : `${text} — موقع محدد على الخريطة`;
  return full.slice(0, 160);
}
