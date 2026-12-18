import { zoneBoundary } from "../../shared/zone-shape";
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

interface GovDef {
  id: string;
  nameAr: string;
  lat: number;
  lng: number;
  /** مدن ومراكز المحافظة — أول مدينة هي مركز الهَب. */
  cities: Array<{ id: string; nameAr: string; lat: number; lng: number }>;
}

/** شبكة التغطية القومية — هَب لكل محافظة مع أهم مدنها. */
const GOVERNORATE_DEFS: GovDef[] = [
  {
    id: "cairo", nameAr: "القاهرة", lat: 30.0444, lng: 31.2357,
    cities: [
      { id: "cairo-downtown", nameAr: "وسط البلد", lat: 30.0459, lng: 31.2393 },
      { id: "nasr-city", nameAr: "مدينة نصر", lat: 30.0626, lng: 31.3497 },
      { id: "heliopolis", nameAr: "مصر الجديدة", lat: 30.0878, lng: 31.3241 },
      { id: "maadi", nameAr: "المعادي", lat: 29.9603, lng: 31.2569 },
      { id: "new-cairo", nameAr: "القاهرة الجديدة", lat: 30.0074, lng: 31.4913 },
      { id: "shorouk", nameAr: "الشروق", lat: 30.1234, lng: 31.6156 },
      { id: "helwan", nameAr: "حلوان", lat: 29.8419, lng: 31.3342 },
    ],
  },
  {
    id: "giza", nameAr: "الجيزة", lat: 30.0131, lng: 31.2089,
    cities: [
      { id: "giza-city", nameAr: "الجيزة", lat: 30.0131, lng: 31.2089 },
      { id: "dokki", nameAr: "الدقي", lat: 30.0385, lng: 31.2119 },
      { id: "mohandessin", nameAr: "المهندسين", lat: 30.0571, lng: 31.2004 },
      { id: "6-october", nameAr: "6 أكتوبر", lat: 29.9285, lng: 30.9188 },
      { id: "sheikh-zayed", nameAr: "الشيخ زايد", lat: 30.0444, lng: 30.9714 },
      { id: "haram", nameAr: "الهرم", lat: 29.9869, lng: 31.1522 },
    ],
  },
  {
    id: "qalyubia", nameAr: "القليوبية", lat: 30.4595, lng: 31.1786,
    cities: [
      { id: "banha", nameAr: "بنها", lat: 30.4595, lng: 31.1786 },
      { id: "shubra-el-kheima", nameAr: "شبرا الخيمة", lat: 30.1286, lng: 31.2422 },
      { id: "qalyub", nameAr: "قليوب", lat: 30.1792, lng: 31.2056 },
      { id: "obour", nameAr: "العبور", lat: 30.2286, lng: 31.4708 },
    ],
  },
  {
    id: "alexandria", nameAr: "الإسكندرية", lat: 31.2001, lng: 29.9187,
    cities: [
      { id: "alex-center", nameAr: "الإسكندرية", lat: 31.2001, lng: 29.9187 },
      { id: "montaza", nameAr: "المنتزه", lat: 31.2847, lng: 30.0136 },
      { id: "borg-el-arab", nameAr: "برج العرب", lat: 30.9167, lng: 29.5667 },
      { id: "agami", nameAr: "العجمي", lat: 31.1069, lng: 29.7694 },
    ],
  },
  {
    id: "beheira", nameAr: "البحيرة", lat: 31.0341, lng: 30.4682,
    cities: [
      { id: "damanhour", nameAr: "دمنهور", lat: 31.0341, lng: 30.4682 },
      { id: "kafr-el-dawwar", nameAr: "كفر الدوار", lat: 31.1341, lng: 30.1281 },
      { id: "rashid", nameAr: "رشيد", lat: 31.4044, lng: 30.4164 },
      { id: "edku", nameAr: "إدكو", lat: 31.3039, lng: 30.2947 },
    ],
  },
  {
    id: "kafr-el-sheikh", nameAr: "كفر الشيخ", lat: 31.1117, lng: 30.9397,
    cities: [
      { id: "kafr-el-sheikh-city", nameAr: "كفر الشيخ", lat: 31.1117, lng: 30.9397 },
      { id: "desouk", nameAr: "دسوق", lat: 31.1314, lng: 30.6472 },
      { id: "baltim", nameAr: "بلطيم", lat: 31.5578, lng: 31.0894 },
    ],
  },
  {
    id: "gharbia", nameAr: "الغربية", lat: 30.7885, lng: 31.0019,
    cities: [
      { id: "tanta", nameAr: "طنطا", lat: 30.7885, lng: 31.0019 },
      { id: "mahalla", nameAr: "المحلة الكبرى", lat: 30.9706, lng: 31.1669 },
      { id: "kafr-el-zayat", nameAr: "كفر الزيات", lat: 30.8247, lng: 30.8153 },
      { id: "zefta", nameAr: "زفتى", lat: 30.7128, lng: 31.2439 },
    ],
  },
  {
    id: "menoufia", nameAr: "المنوفية", lat: 30.5972, lng: 30.9876,
    cities: [
      { id: "shibin-el-kom", nameAr: "شبين الكوم", lat: 30.5545, lng: 31.0094 },
      { id: "sadat-city", nameAr: "مدينة السادات", lat: 30.3647, lng: 30.5194 },
      { id: "menouf", nameAr: "منوف", lat: 30.4658, lng: 30.9308 },
      { id: "ashmoun", nameAr: "أشمون", lat: 30.2981, lng: 30.9744 },
    ],
  },
  {
    id: "sharqia", nameAr: "الشرقية", lat: 30.5877, lng: 31.5020,
    cities: [
      { id: "zagazig", nameAr: "الزقازيق", lat: 30.5877, lng: 31.5020 },
      { id: "10th-ramadan", nameAr: "العاشر من رمضان", lat: 30.2965, lng: 31.7419 },
      { id: "bilbeis", nameAr: "بلبيس", lat: 30.4189, lng: 31.5575 },
      { id: "minya-el-qamh", nameAr: "منيا القمح", lat: 30.4642, lng: 31.4425 },
    ],
  },
  {
    id: "damietta", nameAr: "دمياط", lat: 31.4165, lng: 31.8133,
    cities: [
      { id: "damietta-city", nameAr: "دمياط", lat: 31.4165, lng: 31.8133 },
      { id: "new-damietta", nameAr: "دمياط الجديدة", lat: 31.4414, lng: 31.6608 },
      { id: "ras-el-bar", nameAr: "رأس البر", lat: 31.5106, lng: 31.8347 },
    ],
  },
  {
    id: "port-said", nameAr: "بورسعيد", lat: 31.2653, lng: 32.3019,
    cities: [
      { id: "port-said-city", nameAr: "بورسعيد", lat: 31.2653, lng: 32.3019 },
      { id: "port-fouad", nameAr: "بورفؤاد", lat: 31.2478, lng: 32.3231 },
    ],
  },
  {
    id: "ismailia", nameAr: "الإسماعيلية", lat: 30.5965, lng: 32.2715,
    cities: [
      { id: "ismailia-city", nameAr: "الإسماعيلية", lat: 30.5965, lng: 32.2715 },
      { id: "fayed", nameAr: "فايد", lat: 30.3231, lng: 32.3011 },
      { id: "qantara", nameAr: "القنطرة", lat: 30.8592, lng: 32.3186 },
    ],
  },
  {
    id: "suez", nameAr: "السويس", lat: 29.9668, lng: 32.5498,
    cities: [
      { id: "suez-city", nameAr: "السويس", lat: 29.9668, lng: 32.5498 },
      { id: "ain-sokhna", nameAr: "العين السخنة", lat: 29.6000, lng: 32.3167 },
    ],
  },
  {
    id: "north-sinai", nameAr: "شمال سيناء", lat: 31.1313, lng: 33.8031,
    cities: [
      { id: "arish", nameAr: "العريش", lat: 31.1313, lng: 33.8031 },
      { id: "bir-el-abd", nameAr: "بئر العبد", lat: 31.0167, lng: 33.0000 },
    ],
  },
  {
    id: "south-sinai", nameAr: "جنوب سيناء", lat: 27.9158, lng: 34.3300,
    cities: [
      { id: "sharm-el-sheikh", nameAr: "شرم الشيخ", lat: 27.9158, lng: 34.3300 },
      { id: "dahab", nameAr: "دهب", lat: 28.5091, lng: 34.5136 },
      { id: "tor-sinai", nameAr: "طور سيناء", lat: 28.2417, lng: 33.6222 },
    ],
  },
  {
    id: "red-sea", nameAr: "البحر الأحمر", lat: 27.2579, lng: 33.8116,
    cities: [
      { id: "hurghada", nameAr: "الغردقة", lat: 27.2579, lng: 33.8116 },
      { id: "safaga", nameAr: "سفاجا", lat: 26.7333, lng: 33.9333 },
      { id: "marsa-alam", nameAr: "مرسى علم", lat: 25.0676, lng: 34.8903 },
    ],
  },
  {
    id: "matrouh", nameAr: "مطروح", lat: 31.3543, lng: 27.2373,
    cities: [
      { id: "marsa-matrouh", nameAr: "مرسى مطروح", lat: 31.3543, lng: 27.2373 },
      { id: "el-alamein", nameAr: "العلمين", lat: 30.8300, lng: 28.9500 },
      { id: "siwa", nameAr: "سيوة", lat: 29.2041, lng: 25.5195 },
    ],
  },
  {
    id: "fayoum", nameAr: "الفيوم", lat: 29.3084, lng: 30.8428,
    cities: [
      { id: "fayoum-city", nameAr: "الفيوم", lat: 29.3084, lng: 30.8428 },
      { id: "sinnuris", nameAr: "سنورس", lat: 29.4103, lng: 30.8681 },
    ],
  },
  {
    id: "beni-suef", nameAr: "بني سويف", lat: 29.0661, lng: 31.0994,
    cities: [
      { id: "beni-suef-city", nameAr: "بني سويف", lat: 29.0661, lng: 31.0994 },
      { id: "el-wasta", nameAr: "الواسطى", lat: 29.3369, lng: 31.2019 },
    ],
  },
  {
    id: "minya", nameAr: "المنيا", lat: 28.1099, lng: 30.7503,
    cities: [
      { id: "minya-city", nameAr: "المنيا", lat: 28.1099, lng: 30.7503 },
      { id: "mallawi", nameAr: "ملوي", lat: 27.7314, lng: 30.8419 },
      { id: "beni-mazar", nameAr: "بني مزار", lat: 28.5044, lng: 30.8006 },
    ],
  },
  {
    id: "assiut", nameAr: "أسيوط", lat: 27.1809, lng: 31.1837,
    cities: [
      { id: "assiut-city", nameAr: "أسيوط", lat: 27.1809, lng: 31.1837 },
      { id: "abnub", nameAr: "أبنوب", lat: 27.2683, lng: 31.1494 },
      { id: "dairut", nameAr: "ديروط", lat: 27.5544, lng: 30.8100 },
    ],
  },
  {
    id: "sohag", nameAr: "سوهاج", lat: 26.5591, lng: 31.6957,
    cities: [
      { id: "sohag-city", nameAr: "سوهاج", lat: 26.5591, lng: 31.6957 },
      { id: "akhmim", nameAr: "أخميم", lat: 26.5667, lng: 31.7458 },
      { id: "girga", nameAr: "جرجا", lat: 26.3386, lng: 31.8914 },
    ],
  },
  {
    id: "qena", nameAr: "قنا", lat: 26.1551, lng: 32.7160,
    cities: [
      { id: "qena-city", nameAr: "قنا", lat: 26.1551, lng: 32.7160 },
      { id: "nag-hammadi", nameAr: "نجع حمادي", lat: 26.0490, lng: 32.2394 },
      { id: "qus", nameAr: "قوص", lat: 25.9156, lng: 32.7614 },
    ],
  },
  {
    id: "luxor", nameAr: "الأقصر", lat: 25.6872, lng: 32.6396,
    cities: [
      { id: "luxor-city", nameAr: "الأقصر", lat: 25.6872, lng: 32.6396 },
      { id: "esna", nameAr: "إسنا", lat: 25.2934, lng: 32.5542 },
    ],
  },
  {
    id: "aswan", nameAr: "أسوان", lat: 24.0889, lng: 32.8998,
    cities: [
      { id: "aswan-city", nameAr: "أسوان", lat: 24.0889, lng: 32.8998 },
      { id: "kom-ombo", nameAr: "كوم أمبو", lat: 24.4764, lng: 32.9444 },
      { id: "abu-simbel", nameAr: "أبو سمبل", lat: 22.3372, lng: 31.6258 },
    ],
  },
  {
    id: "new-valley", nameAr: "الوادي الجديد", lat: 25.4514, lng: 30.5464,
    cities: [
      { id: "kharga", nameAr: "الخارجة", lat: 25.4514, lng: 30.5464 },
      { id: "dakhla", nameAr: "الداخلة", lat: 25.5000, lng: 29.0000 },
    ],
  },
];

const R_EARTH = 6371;
function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R_EARTH * Math.asin(Math.sqrt(s)) * 1.25; // معامل الطرق
}

const NATIONAL_HUBS: Hub[] = GOVERNORATE_DEFS.map((g) => ({
  id: g.id,
  nameAr: g.cities[0]?.nameAr ?? g.nameAr,
  governorateAr: g.nameAr,
  lat: g.lat,
  lng: g.lng,
  zones: g.cities.map((c) => ({
    id: c.id,
    nameAr: c.nameAr,
    km: Math.max(2, Math.round(haversine({ lat: g.lat, lng: g.lng }, c))),
  })),
  neighbors: {},
}));

export const HUBS: Hub[] = [
  ...DAKAHLIA_HUBS_DEF.map((h) => ({ ...h, governorateAr: "الدقهلية" })),
  ...NATIONAL_HUBS,
];

/** كل مناطق التشغيل على مستوى الجمهورية — قائمة احتياطية لو السيرفر مرجّعش مناطق. */
export const DAKAHLIA_HUBS = HUBS.flatMap((h) =>
  h.zones.map((z) => ({ id: z.id, nameAr: z.nameAr })),
);

/** نفس القائمة باسم أوضح — كل مناطق التشغيل في مصر. */
export const EGYPT_ZONES = DAKAHLIA_HUBS;

/** المحافظات المغطّاة ومناطقها — تُستخدم في اختيار العنوان. */
export const GOVERNORATES: Array<{ id: string; nameAr: string; zones: HubZone[] }> = [
  {
    id: "dakahlia",
    nameAr: "الدقهلية",
    zones: DAKAHLIA_HUBS_DEF.flatMap((h) => h.zones),
  },
  ...GOVERNORATE_DEFS.map((g) => ({
    id: g.id,
    nameAr: g.nameAr,
    zones: g.cities.map((c) => ({ id: c.id, nameAr: c.nameAr, km: 0 })),
  })),
];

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

  const known = ha.neighbors[hb.id] ?? hb.neighbors[ha.id];
  if (known != null) return a.km + known + b.km;

  // مسافة بين المحافظات — تُحسب من إحداثيات الهَبّات
  const ca = zoneCoords(a.id) ?? (ha.lat != null ? { lat: ha.lat, lng: ha.lng! } : null);
  const cb = zoneCoords(b.id) ?? (hb.lat != null ? { lat: hb.lat, lng: hb.lng! } : null);
  if (ca && cb) return Math.round(haversine(ca, cb));

  return a.km + 40 + b.km;
}

export type DeliveryTierId =
  | "bike"
  | "fast"
  | "normal"
  | "high"
  | "handover"
  | "intercity"
  | "longhaul"
  | "national";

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
  {
    id: "intercity",
    nameAr: "بين المدن",
    maxKm: 80,
    fee: 6500,
    etaMin: 90,
    etaMax: 150,
    note: "توصيل بين المدن — حتى 80 كم",
  },
  {
    id: "longhaul",
    nameAr: "بين المحافظات",
    maxKm: 300,
    fee: 11000,
    etaMin: 180,
    etaMax: 360,
    note: "توصيل بين المحافظات — حتى 300 كم",
  },
  {
    id: "national",
    nameAr: "شحن لكل مصر",
    maxKm: MAX_DELIVERY_KM,
    fee: 18000,
    etaMin: 720,
    etaMax: 2880,
    note: "شحن لكل محافظات مصر — من يوم لـ 3 أيام",
  },
];

export function tierForKm(km: number): DeliveryTier | null {
  return DELIVERY_TIERS.find((t) => km <= t.maxKm) ?? null;
}

/**
 * قائمة المناطق المعروضة تأتي من السيرفر فقط، بلا مناطق احتياطية محلية.
 * السيرفر بيرجّع أحياناً array وأحياناً envelope { items: [...] }.
 */
export function resolveZones(serverZones?: unknown): Zone[] {
  const list = Array.isArray(serverZones)
    ? (serverZones as Zone[])
    : (((serverZones as { items?: Zone[]; zones?: Zone[]; data?: Zone[] })?.items ??
        (serverZones as { zones?: Zone[] })?.zones ??
        (serverZones as { data?: Zone[] })?.data) as Zone[] | undefined);
  const out: Zone[] = [];
  const seen = new Set<string>();
  for (const item of list ?? []) {
    const group = item as Zone & { zones?: Array<Zone & { objectId?: string }> };
    const areas = Array.isArray(group.zones) ? group.zones : [group];
    for (const area of areas) {
      const id = area._id ?? (area as { objectId?: string }).objectId;
      if (!id || !area.nameAr || area.deliverable === false || area.active === false || seen.has(id)) continue;
      seen.add(id);
      const raw = area as Zone & { geometry?: unknown; polygonGeoJSON?: unknown; polygon?: unknown; radiusMeters?: number };
      // Same shape rules as the app, including plain [lat, lng] `polygon` pairs.
      const boundary = zoneBoundary(raw);
      out.push({ ...area, _id: id, governorateAr: area.governorateAr ?? group.governorateAr, governorateId: area.governorateId ?? group.governorateId,
        ...(boundary ? { boundary } : {}),
        ...(raw.radiusKm ? { radiusKm: raw.radiusKm } : typeof raw.radiusMeters === "number" && raw.radiusMeters > 0 ? { radiusKm: raw.radiusMeters / 1000 } : {}),
      });
    }
  }
  return out;
}

export function serviceZoneGroups(zones: Zone[]) {
  const groups = new Map<string, Zone[]>();
  for (const zone of zones) {
    if (zone.deliverable === false) continue;
    const name = zone.governorateAr ?? "مناطق الخدمة";
    const areas = groups.get(name) ?? [];
    areas.push(zone);
    groups.set(name, areas);
  }
  return [...groups].map(([nameAr, areas]) => ({ nameAr, zones: areas }));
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
  // باقي محافظات مصر
  ...Object.fromEntries(
    GOVERNORATE_DEFS.flatMap((g) => [
      [g.id, { lat: g.lat, lng: g.lng }] as const,
      ...g.cities.map((c) => [c.id, { lat: c.lat, lng: c.lng }] as const),
    ]),
  ),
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
