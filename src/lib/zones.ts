import type { Zone } from "@/lib/types";

/**
 * مناطق التشغيل الرسمية لـ AHO — محافظة الدقهلية (19 hub).
 * تُستخدم كقائمة احتياطية عندما لا يرجّع السيرفر مناطق،
 * وكمرجع لعرض نطاق الخدمة داخل التطبيق.
 */
export const DAKAHLIA_HUBS = [
  { id: "mansoura", nameAr: "المنصورة" },
  { id: "talkha", nameAr: "طلخا" },
  { id: "mit-ghamr", nameAr: "ميت غمر" },
  { id: "dekernes", nameAr: "دكرنس" },
  { id: "aga", nameAr: "أجا" },
  { id: "senbellawein", nameAr: "السنبلاوين" },
  { id: "belqas", nameAr: "بلقاس" },
  { id: "sherbin", nameAr: "شربين" },
  { id: "manzala", nameAr: "المنزلة" },
  { id: "minyat-el-nasr", nameAr: "منية النصر" },
  { id: "tami-el-amdid", nameAr: "تمي الأمديد" },
  { id: "gamalia", nameAr: "الجمالية" },
  { id: "bani-obeid", nameAr: "بني عبيد" },
  { id: "mahallat-damana", nameAr: "محلة دمنة" },
  { id: "mit-salsil", nameAr: "ميت سلسيل" },
  { id: "gamasa", nameAr: "جمصة" },
  { id: "nabroh", nameAr: "نبروه" },
  { id: "matareya", nameAr: "المطرية" },
  { id: "kurdi", nameAr: "الكردي" },
] as const;

export const GOVERNORATE_AR = "الدقهلية";

/**
 * قائمة المناطق المعروضة: مناطق السيرفر إن وُجدت، وإلا مراكز الدقهلية.
 * السيرفر بيرجّع أحياناً array وأحياناً envelope { items: [...] }، فبنتعامل مع الاتنين
 * — لو رجعنا للـ fallback المحلي بيتبعت slug للسيرفر وبيرفض العنوان.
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

