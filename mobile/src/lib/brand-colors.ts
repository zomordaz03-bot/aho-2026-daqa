/** Customer artwork palette; independent of native UI for receipts and notifications. */
export const BRAND = "#003CDD";
export const ACCENT = "#FF9500";
export const BRAND_ON = "#FFFFFF";
export const ACCENT_ON = "#172033";
export const BRAND_CONTAINER = "#E6EDFF";
export const BRAND_CONTAINER_ON = "#002579";
export const ACCENT_CONTAINER = "#FFF0DB";
export const ACCENT_CONTAINER_ON = "#653600";

/** Floating navigation: neutral shell with the existing brand selection. */
export const NAV_COLORS = {
  surface: "#292929",
  muted: "#A8A8A8",
  outline: "#FFFFFF0F",
  shadow: "#000000",
  active: BRAND,
  onActive: BRAND_ON,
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