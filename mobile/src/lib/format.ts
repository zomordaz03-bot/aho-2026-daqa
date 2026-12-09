/**
 * Arabic-Indic digits for the Arabic UI ("٤٫٠٠"); the live English translator
 * converts them back to Latin digits, so English screens show "4.00".
 */
export function arabicDigits(value: string | number): string {
  return String(value)
    .replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)))
    .replace(/\./g, "٫")
    .replace(/,/g, "٬");
}

/** Formats piasters to Egyptian pounds, e.g. "٤٫٠٠ ج.م" (engine-independent, unlike toLocaleString). */
export function formatEGP(piasters: number | undefined | null): string {
  const value = (piasters ?? 0) / 100;
  const [whole, frac] = Math.abs(value).toFixed(2).split(".");
  const grouped = (whole ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${value < 0 ? "-" : ""}${arabicDigits(`${grouped}.${frac}`)} ج.م`;
}

/** Store rating label: "جديد" until a store has real ratings, never "0.0". */
export function ratingLabel(rating: number | undefined | null): string | null {
  return typeof rating === "number" && Number.isFinite(rating) && rating > 0 ? arabicDigits(rating.toFixed(1)) : null;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("ar-EG", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export const ORDER_STATUS_AR: Record<string, string> = {
  pending: "بانتظار التأكيد",
  accepted: "تم القبول",
  preparing: "بيتجهّز",
  ready: "جاهز للاستلام",
  assigned: "تم تعيين كابتن",
  picked_up: "الكابتن استلم الطلب",
  on_the_way: "الكابتن في الطريق",
  arrived: "الكابتن وصل",
  delivered: "تم التوصيل",
  cancelled: "ملغي",
};
