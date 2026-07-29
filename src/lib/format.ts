// All monetary values in the app are stored as integer piasters (قرش).
// 100 قرش = 1 جنيه مصري.

export const PIASTERS_PER_POUND = 100;

/** Convert pounds (جنيه) to integer piasters (قرش). */
export function poundsToPiasters(pounds: number): number {
  return Math.round((Number(pounds) || 0) * PIASTERS_PER_POUND);
}

/** Convert piasters to pounds as a decimal number. */
export function piastersToPounds(piasters: number): number {
  return (Number(piasters) || 0) / PIASTERS_PER_POUND;
}

/**
 * Format piasters -> "12.50 ج.م"
 * Always shows جنيه + قروش (خانتين عشريتين) — العملة الجنيه المصري.
 */
export function formatEGP(piasters: number): string {
  const egp = piastersToPounds(Math.round(Number(piasters) || 0));
  const formatted = egp.toLocaleString("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true,
  });
  return `${formatted} ج.م`;
}

/** Same as formatEGP but with latin digits (useful for inputs/receipts). */
export function formatEGPLatin(piasters: number): string {
  const egp = piastersToPounds(Math.round(Number(piasters) || 0));
  return `${egp.toLocaleString("en-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} EGP`;
}

export function formatPhone(phone: string): string {
  return phone.replace(/^\+20/, "0");
}
