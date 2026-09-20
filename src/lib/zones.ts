import type { Zone } from "@/lib/types";

/**
 * مناطق التشغيل الرسمية لـ AHO — تغطية كل محافظات مصر (27 محافظة) عبر شبكة هَبّات.
 * كل هَب بيخدم دائرة نصف قطرها ~15 كم، وأبعد من كده بيتحوّل لأقرب هَب،
 * والمسافات بين المحافظات بتتحسب بنطاقات توصيل بين المدن.
 */
export const GOVERNORATE_AR = "كل محافظات مصر";
/** نص التغطية المستخدم في واجهات التطبيق. */
export const COVERAGE_AR = "كل محافظات مصر";

/** أقصى مسافة يخدمها الهَب مباشرة (كم). */
export const HUB_RADIUS_KM = 15;
/** فوق كده الطلب بيتحوّل لأقرب هَب تاني. */
export const HANDOVER_KM = 25;
/** أقصى مسافة توصيل بين المحافظات (كم). */
export const MAX_DELIVERY_KM = 1200;

export interface HubZone {
  id: string;
  nameAr: string;
  /** المسافة التقريبية من مركز الهَب (كم). */
  km: number;
}

export interface Hub {
  id: string;
  nameAr: string;
  /** المحافظة التابع لها الهَب. */
  governorateAr?: string;
  /** إحداثيات مركز الهَب. */
  lat?: number;
  lng?: number;
  /** المناطق التابعة للهَب. */
  zones: HubZone[];
  /** المسافات التقريبية لباقي الهَبّات (كم). */
  neighbors: Record<string, number>;
}

const DAKAHLIA_HUBS_DEF: Hub[] = [
  {
    id: "mansoura",
    nameAr: "المنصورة",
    zones: [
      { id: "mansoura", nameAr: "المنصورة", km: 2 },
      { id: "talkha", nameAr: "طلخا", km: 6 },
      { id: "mahallat-damana", nameAr: "محلة دمنة", km: 9 },
      { id: "nabroh", nameAr: "نبروه", km: 13 },
    ],
    neighbors: { belqas: 25, aga: 22, "mit-ghamr": 30, dekernes: 22, "minyat-el-nasr": 20, manzala: 45 },
  },
  {
    id: "belqas",
    nameAr: "بلقاس",
    zones: [
      { id: "belqas", nameAr: "بلقاس", km: 2 },
      { id: "gamasa", nameAr: "جمصة", km: 25 },
      { id: "sherbin", nameAr: "شربين", km: 20 },
    ],
    neighbors: { mansoura: 25, "minyat-el-nasr": 22, manzala: 35, dekernes: 30, aga: 40, "mit-ghamr": 55 },
  },
  {
    id: "aga",
    nameAr: "أجا",
    zones: [
      { id: "aga", nameAr: "أجا", km: 2 },
      { id: "senbellawein", nameAr: "السنبلاوين", km: 12 },
      { id: "tami-el-amdid", nameAr: "تمي الأمديد", km: 18 },
    ],
    neighbors: { mansoura: 22, "mit-ghamr": 25, dekernes: 20, belqas: 40, "minyat-el-nasr": 30, manzala: 50 },
  },
  {
    id: "mit-ghamr",
    nameAr: "ميت غمر",
    zones: [
      { id: "mit-ghamr", nameAr: "ميت غمر", km: 2 },
      { id: "kurdi", nameAr: "الكردي", km: 12 },
    ],
    neighbors: { aga: 25, mansoura: 30, dekernes: 35, belqas: 55, "minyat-el-nasr": 45, manzala: 60 },
  },
  {
    id: "dekernes",
    nameAr: "دكرنس",
    zones: [
      { id: "dekernes", nameAr: "دكرنس", km: 2 },
      { id: "bani-obeid", nameAr: "بني عبيد", km: 10 },
    ],
    neighbors: { mansoura: 22, aga: 20, "minyat-el-nasr": 18, manzala: 30, belqas: 30, "mit-ghamr": 35 },
  },
  {
    id: "minyat-el-nasr",
    nameAr: "منية النصر",
    zones: [
      { id: "minyat-el-nasr", nameAr: "منية النصر", km: 2 },
      { id: "mit-salsil", nameAr: "ميت سلسيل", km: 12 },
      { id: "gamalia", nameAr: "الجمالية", km: 20 },
    ],
    neighbors: { mansoura: 20, dekernes: 18, belqas: 22, manzala: 25, aga: 30, "mit-ghamr": 45 },
  },
  {
    id: "manzala",
    nameAr: "المنزلة",
    zones: [
      { id: "manzala", nameAr: "المنزلة", km: 2 },
      { id: "matareya", nameAr: "المطرية", km: 14 },
    ],
    neighbors: { "minyat-el-nasr": 25, dekernes: 30, belqas: 35, mansoura: 45, aga: 50, "mit-ghamr": 60 },
  },
];

/** كل مناطق التشغيل (19 منطقة) — تُستخدم كقائمة احتياطية لو السيرفر مرجّعش مناطق. */
export const DAKAHLIA_HUBS = HUBS.flatMap((h) =>
  h.zones.map((z) => ({ id: z.id, nameAr: z.nameAr })),
);

export function hubOfZone(zoneId?: string | null): Hub | null {
  if (!zoneId) return null;
  return HUBS.find((h) => h.zones.some((z) => z.id === zoneId)) ?? null;
}

export function zoneEntry(zoneId?: string | null): HubZone | null {
  if (!zoneId) return null;
  for (const h of HUBS) {
    const z = h.zones.find((x) => x.id === zoneId);
    if (z) return z;
  }
  return null;
}

/** مسافة تقريبية بين منطقتين حسب خطة الهَبّات (كم). */
export function distanceKm(fromZoneId?: string | null, toZoneId?: string | null): number | null {
  const a = zoneEntry(fromZoneId);
  const b = zoneEntry(toZoneId);
  if (!a || !b) return null;
  if (a.id === b.id) return Math.min(a.km, 2);

  const ha = hubOfZone(a.id)!;
  const hb = hubOfZone(b.id)!;
  if (ha.id === hb.id) return Math.abs(a.km - b.km) || Math.max(a.km, b.km);

  const hubGap = ha.neighbors[hb.id] ?? hb.neighbors[ha.id] ?? 40;
  return a.km + hubGap + b.km;
}

export type DeliveryTierId = "bike" | "fast" | "normal" | "high" | "handover";

export interface DeliveryTier {
  id: DeliveryTierId;
  nameAr: string;
  maxKm: number;
  /** الرسوم بالقروش. */
  fee: number;
  etaMin: number;
  etaMax: number;
  note: string;
}

/** نطاقات التوصيل حسب المسافة داخل الهَب. */
export const DELIVERY_TIERS: DeliveryTier[] = [
  {
    id: "bike",
    nameAr: "عجلة",
    maxKm: 2,
    fee: 800,
    etaMin: 10,
    etaMax: 20,
    note: "توصيل بالعجلة داخل نفس المنطقة",
  },
  {
    id: "fast",
    nameAr: "سريع",
    maxKm: 5,
    fee: 1200,
    etaMin: 15,
    etaMax: 25,
    note: "نطاق سريع — أقل من 5 كم",
  },
  {
    id: "normal",
    nameAr: "عادي",
    maxKm: 10,
    fee: 2000,
    etaMin: 25,
    etaMax: 40,
    note: "نطاق عادي — حتى 10 كم",
  },
  {
    id: "high",
    nameAr: "رسوم أعلى",
    maxKm: HUB_RADIUS_KM,
    fee: 3000,
    etaMin: 40,
    etaMax: 60,
    note: "نطاق بعيد داخل الهَب — حتى 15 كم",
  },
  {
    id: "handover",
    nameAr: "تحويل لهَب تاني",
    maxKm: HANDOVER_KM,
    fee: 4200,
    etaMin: 60,
    etaMax: 90,
    note: "الطلب بيتحوّل لأقرب هَب — مسافة أطول",
  },
];

export function tierForKm(km: number): DeliveryTier | null {
  return DELIVERY_TIERS.find((t) => km <= t.maxKm) ?? null;
}

/**
 * قائمة المناطق المعروضة: مناطق السيرفر إن وُجدت، وإلا مناطق الدقهلية المحلية.
 * السيرفر بيرجّع أحياناً array وأحياناً envelope { items: [...] }.
 */
export function resolveZones(serverZones?: unknown): Zone[] {
  const list = Array.isArray(serverZones)
    ? (serverZones as Zone[])
    : (((serverZones as { items?: Zone[]; zones?: Zone[]; data?: Zone[] })?.items ??
        (serverZones as { zones?: Zone[] })?.zones ??
        (serverZones as { data?: Zone[] })?.data) as Zone[] | undefined);
  if (list && list.length) return list;
  return DAKAHLIA_HUBS.map((h) => ({ _id: h.id, nameAr: h.nameAr }) as Zone);
}

/**
 * إحداثيات تقريبية لمراكز مناطق التشغيل — بتُستخدم كوجهة احتياطية على الخريطة
 * لما الباك اند ميبعتش lat/lng مع عنوان الطلب.
 */
export const ZONE_COORDS: Record<string, { lat: number; lng: number }> = {
  mansoura: { lat: 31.0409, lng: 31.3785 },
  talkha: { lat: 31.0545, lng: 31.3778 },
  "mahallat-damana": { lat: 31.0956, lng: 31.4306 },
  nabroh: { lat: 31.1069, lng: 31.4739 },
  belqas: { lat: 31.2081, lng: 31.3556 },
  gamasa: { lat: 31.4472, lng: 31.5019 },
  sherbin: { lat: 31.1897, lng: 31.5222 },
  aga: { lat: 30.9481, lng: 31.2903 },
  senbellawein: { lat: 30.8792, lng: 31.4544 },
  "tami-el-amdid": { lat: 31.0075, lng: 31.6069 },
  "mit-ghamr": { lat: 30.7181, lng: 31.2589 },
  kurdi: { lat: 30.7972, lng: 31.3167 },
  dekernes: { lat: 31.0906, lng: 31.5942 },
  "bani-obeid": { lat: 31.0378, lng: 31.5342 },
  "minyat-el-nasr": { lat: 31.1483, lng: 31.5153 },
  "mit-salsil": { lat: 31.1747, lng: 31.6733 },
  gamalia: { lat: 31.1928, lng: 31.8672 },
  manzala: { lat: 31.1583, lng: 31.9333 },
  matareya: { lat: 31.1808, lng: 32.0331 },
};

/** مرادفات أكواد المناطق بين السيرفر والقائمة المحلية. */
const ZONE_CODE_ALIASES: Record<string, string> = {
  nabrouh: "nabroh",
  "mahalla-demna": "mahallat-damana",
  "temay-el-amdeed": "tami-el-amdid",
  "el-kurdi": "kurdi",
  "bani-ebeid": "bani-obeid",
  sinbillawayn: "senbellawein",
  gamaliya: "gamalia",
  matariyya: "matareya",
};

/** إحداثيات منطقة التشغيل لو موجودة. */
export function zoneCoords(zoneId?: string | null) {
  if (!zoneId) return null;
  const key = ZONE_CODE_ALIASES[zoneId] ?? zoneId;
  return ZONE_COORDS[key] ?? null;
}

/**
 * إحداثيات تقريبية لمنطقة قادمة من السيرفر: من الحقول المباشرة، ثم من الكود،
 * ثم من مركز الهَب التابعة له. بتُستخدم كقيمة مبدئية لحفظ العنوان.
 */
export function coordsForZone(
  zone?:
    | {
        _id?: string;
        code?: string;
        lat?: number;
        lng?: number;
        center?: { lat?: number; lng?: number };
        hub?: { code?: string; center?: { lat?: number; lng?: number } };
      }
    | null,
): { lat: number; lng: number } | null {
  if (!zone) return null;
  if (typeof zone.lat === "number" && typeof zone.lng === "number") {
    return { lat: zone.lat, lng: zone.lng };
  }
  if (typeof zone.center?.lat === "number" && typeof zone.center?.lng === "number") {
    return { lat: zone.center.lat, lng: zone.center.lng };
  }
  const byCode = zoneCoords(zone.code) ?? zoneCoords(zone._id);
  if (byCode) return byCode;
  if (typeof zone.hub?.center?.lat === "number" && typeof zone.hub?.center?.lng === "number") {
    return { lat: zone.hub.center.lat, lng: zone.hub.center.lng };
  }
  return zoneCoords(zone.hub?.code);
}
