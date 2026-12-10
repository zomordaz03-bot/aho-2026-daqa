/** Customer artwork palette; independent of native UI for receipts and notifications. */
export const BRAND = "#003CDD";
export const ACCENT = "#FF9500";
export const BRAND_ON = "#FFFFFF";
export const ACCENT_ON = "#172033";
export const BRAND_CONTAINER = "#E6EDFF";
export const BRAND_CONTAINER_ON = "#002579";
export const ACCENT_CONTAINER = "#FFF0DB";
export const ACCENT_CONTAINER_ON = "#653600";

/** Floating navigation: brand-blue shell with a contrasting gold selection. */
export const NAV_COLORS = {
  surface: BRAND,
  muted: BRAND_ON,
  outline: "#FFFFFF0F",
  shadow: "#000000",
  active: ACCENT,
  onActive: ACCENT_ON,
};

/** Reference login: navy header, white sheet, royal-blue actions. */
export const LOGIN_COLORS = {
  header: "#101D50",
  surface: BRAND_ON,
  text: "#172033",
  muted: "#737681",
  field: "#F5F6FB",
  outline: "#999DA8",
  ring: "#FFFFFF14",
  warmRing: "#FF950030",
  back: "#FFFFFF14",
  danger: "#DC2626",
};

/** Derive translucent highlights from the same brand colour, never a second blue. */
export function brandTint(opacity: number): string {
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255).toString(16).padStart(2, "0");
  return `${BRAND}${alpha}`;
}
/** Opaque brand wash over white (same blue, no new hue) for surfaces that cannot be translucent. */
export function brandWash(amount: number): string {
  const a = Math.max(0, Math.min(1, amount));
  const hex = BRAND.slice(1);
  const mix = (i: number) => Math.round(255 + (parseInt(hex.slice(i, i + 2), 16) - 255) * a).toString(16).padStart(2, "0");
  return `#${mix(0)}${mix(2)}${mix(4)}`.toUpperCase();
}
