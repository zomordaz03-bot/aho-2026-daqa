/**
 * Why a customer cancels an order. These labels are what the app shows on the
 * tracking screen and what the backend stores on the order, so they must stay
 * in sync with the English dictionary — a reason with no translation would be
 * left in Arabic for English users.
 */
export const CANCEL_REASONS: { label: string; icon: string }[] = [
  { label: "غيّرت رأيي", icon: "thumb-down-outline" },
  { label: "الطلب اتأخر", icon: "clock-alert-outline" },
  { label: "طلبت بالغلط", icon: "help-circle-outline" },
  { label: "عايز أعدّل الطلب", icon: "pencil-outline" },
];
