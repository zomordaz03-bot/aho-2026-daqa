/** All 27 Egyptian governorates with an approximate centre (for moving the map). */
import type { Zone } from "./types";

export type Governorate = { nameAr: string; nameEn: string; lat?: number; lng?: number };

export const EGYPT_GOVERNORATES: Governorate[] = [
  { nameAr: "القاهرة", nameEn: "Cairo", lat: 30.0444, lng: 31.2357 },
  { nameAr: "الجيزة", nameEn: "Giza", lat: 30.0131, lng: 31.2089 },
  { nameAr: "الإسكندرية", nameEn: "Alexandria", lat: 31.2001, lng: 29.9187 },
  { nameAr: "القليوبية", nameEn: "Qalyubia", lat: 30.3292, lng: 31.2168 },
  { nameAr: "الدقهلية", nameEn: "Dakahlia", lat: 31.0409, lng: 31.3785 },
  { nameAr: "الشرقية", nameEn: "Sharqia", lat: 30.5877, lng: 31.502 },
  { nameAr: "الغربية", nameEn: "Gharbia", lat: 30.7865, lng: 31.0004 },
  { nameAr: "المنوفية", nameEn: "Monufia", lat: 30.5972, lng: 30.9876 },
  { nameAr: "البحيرة", nameEn: "Beheira", lat: 31.0341, lng: 30.4682 },
  { nameAr: "كفر الشيخ", nameEn: "Kafr El Sheikh", lat: 31.1107, lng: 30.9388 },
  { nameAr: "دمياط", nameEn: "Damietta", lat: 31.4165, lng: 31.8133 },
  { nameAr: "بورسعيد", nameEn: "Port Said", lat: 31.2653, lng: 32.3019 },
  { nameAr: "الإسماعيلية", nameEn: "Ismailia", lat: 30.5965, lng: 32.2715 },
  { nameAr: "السويس", nameEn: "Suez", lat: 29.9668, lng: 32.5498 },
  { nameAr: "شمال سيناء", nameEn: "North Sinai", lat: 31.1316, lng: 33.7984 },
  { nameAr: "جنوب سيناء", nameEn: "South Sinai", lat: 28.2417, lng: 33.6222 },
  { nameAr: "الفيوم", nameEn: "Faiyum", lat: 29.3084, lng: 30.8428 },
  { nameAr: "بني سويف", nameEn: "Beni Suef", lat: 29.0661, lng: 31.0994 },
  { nameAr: "المنيا", nameEn: "Minya", lat: 28.1099, lng: 30.7503 },
  { nameAr: "أسيوط", nameEn: "Asyut", lat: 27.1809, lng: 31.1837 },
  { nameAr: "سوهاج", nameEn: "Sohag", lat: 26.5591, lng: 31.6957 },
  { nameAr: "قنا", nameEn: "Qena", lat: 26.1551, lng: 32.716 },
  { nameAr: "الأقصر", nameEn: "Luxor", lat: 25.6872, lng: 32.6396 },
  { nameAr: "أسوان", nameEn: "Aswan", lat: 24.0889, lng: 32.8998 },
  { nameAr: "البحر الأحمر", nameEn: "Red Sea", lat: 27.2579, lng: 33.8116 },
  { nameAr: "الوادي الجديد", nameEn: "New Valley", lat: 25.4519, lng: 30.5465 },
  { nameAr: "مطروح", nameEn: "Matrouh", lat: 31.3543, lng: 27.2373 },
];

/** Loose Arabic normaliser so "محافظة الإسكندرية" matches "الاسكندريه". */
export function normAr(s: string | undefined | null): string {
  return (s ?? "")
    .replace(/محافظة/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ً-ْ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function sameGovernorate(a?: string | null, b?: string | null) {
  return !!a && !!b && normAr(a) === normAr(b);
}

/** Only server-listed service areas can introduce a selectable governorate. */
export function serviceGovernorates(zones: Zone[]): Governorate[] {
  const out: Governorate[] = [];
  for (const zone of zones) {
    const name = zone.governorateAr;
    if (zone.deliverable === false || !name || out.some((g) => sameGovernorate(g.nameAr, name))) continue;
    const known = EGYPT_GOVERNORATES.find((g) => sameGovernorate(g.nameAr, name));
    out.push({ nameAr: name, nameEn: known?.nameEn ?? name, lat: zone.lat ?? known?.lat, lng: zone.lng ?? known?.lng });
  }
  return out;
}

/** Latin spellings phone geocoders return as `region`, whatever the device language. */
const REGION_ALIASES: Record<string, string[]> = {
  "القاهرة": ["Al Qahirah", "El Qahira"],
  "الجيزة": ["Al Jizah", "El Giza", "Gizeh"],
  "الإسكندرية": ["Al Iskandariyah"],
  "القليوبية": ["Al Qalyubiyah", "Qalyubiyya", "Kalyubia", "Qaliubiya"],
  "الدقهلية": ["Ad Daqahliyah", "Dakahliya", "Daqahlia"],
  "الشرقية": ["Ash Sharqiyah", "Sharkia", "Sharqiya"],
  "الغربية": ["Al Gharbiyah", "Gharbiya"],
  "المنوفية": ["Al Minufiyah", "Menofia", "Menoufia", "Monufiya"],
  "البحيرة": ["Al Buhayrah", "Behira", "Buhaira"],
  "كفر الشيخ": ["Kafr ash Shaykh", "Kafrelsheikh"],
  "دمياط": ["Dumyat", "Domiat"],
  "بورسعيد": ["Bur Said", "Port Saeed"],
  "الإسماعيلية": ["Al Ismailiyah", "Ismailiya"],
  "السويس": ["As Suways", "Suweis"],
  "شمال سيناء": ["Shamal Sina"],
  "جنوب سيناء": ["Janub Sina"],
  "الفيوم": ["Al Fayyum", "Fayoum", "Fayum"],
  "بني سويف": ["Bani Suwayf", "Beni Sweif"],
  "المنيا": ["Al Minya", "Minia"],
  "أسيوط": ["Assiut", "Assiout"],
  "سوهاج": ["Suhaj", "Sohaj"],
  "قنا": ["Qina", "Kena"],
  "الأقصر": ["Al Uqsur"],
  "أسوان": ["Assuan"],
  "البحر الأحمر": ["Al Bahr al Ahmar"],
  "الوادي الجديد": ["Al Wadi al Jadid"],
  "مطروح": ["Matruh", "Marsa Matruh"],
};

function latinKey(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\b(governorate|province|muhafazat)\b/g, " ")
    .replace(/(^|[\s-])(al|el|ad|ash|as|ar|an|at|az)[\s-]+/g, "$1")
    .replace(/[^a-z]/g, "");
}

/**
 * Maps the phone geocoder's region (Arabic or Latin, any device language) to the
 * Arabic governorate name used by the server zones. Unknown values return
 * undefined so a raw English label never reaches the UI or the area picker.
 */
export function governorateFromRegion(region?: string | null): string | undefined {
  const value = region?.trim();
  if (!value) return undefined;
  const arabic = EGYPT_GOVERNORATES.find((g) => sameGovernorate(g.nameAr, value));
  if (arabic) return arabic.nameAr;
  const key = latinKey(value);
  if (!key) return undefined;
  return EGYPT_GOVERNORATES.find((g) =>
    [g.nameEn, ...(REGION_ALIASES[g.nameAr] ?? [])].some((name) => latinKey(name) === key),
  )?.nameAr;
}
