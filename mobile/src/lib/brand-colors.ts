/** Customer artwork palette; independent of native UI for receipts and notifications. */
export const BRAND = "#003CDD";
export const ACCENT = "#FF9500";
export const BRAND_ON = "#FFFFFF";
export const ACCENT_ON = "#172033";
export const BRAND_CONTAINER = "#E6EDFF";
export const BRAND_CONTAINER_ON = "#002579";
export const ACCENT_CONTAINER = "#FFF0DB";
export const ACCENT_CONTAINER_ON = "#653600";

/** Derive translucent highlights from the same brand colour, never a second blue. */
export function brandTint(opacity: number): string {
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255).toString(16).padStart(2, "0");
  return `${BRAND}${alpha}`;
}