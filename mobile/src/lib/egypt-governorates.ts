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
    .replace(/[\u064B-\u0652]/g, "")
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
