/**
 * The address map must stay compact so the area picker and the typed address
 * line below it are on screen without scrolling (customer feedback, Nov 2026).
 */
export const ADDRESS_MAP_MIN = 200;
export const ADDRESS_MAP_MAX = 280;
export const ADDRESS_MAP_SHARE = 0.34;

/** Map height for a given window height: a third of the screen, clamped. */
export function addressMapHeight(winHeight: number) {
  if (!Number.isFinite(winHeight) || winHeight <= 0) return ADDRESS_MAP_MAX;
  return Math.max(ADDRESS_MAP_MIN, Math.min(Math.round(winHeight * ADDRESS_MAP_SHARE), ADDRESS_MAP_MAX));
}
