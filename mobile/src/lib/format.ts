/** Formats piasters to Egyptian pounds. */
export function formatEGP(piasters: number | undefined | null): string {
  const value = (piasters ?? 0) / 100;
  return `${value.toLocaleString("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ج.م`;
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
