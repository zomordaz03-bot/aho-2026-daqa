/** Cache only non-personal raster images; authentication failures are never cached. */
export const TILE_CACHE_SECONDS = 7 * 24 * 60 * 60;
export const TILE_CACHE_CONTROL = `private, max-age=${TILE_CACHE_SECONDS}`;
export function tileCoordinates(zRaw: string, xRaw: string, yRaw: string) {
  const z = Number(zRaw), x = Number(xRaw), y = Number(yRaw.replace(/@2x$/, ""));
  if (!Number.isInteger(z) || z < 0 || z > 22) return null;
  const max = 2 ** z;
  return Number.isInteger(x) && x >= 0 && x < max && Number.isInteger(y) && y >= 0 && y < max
    ? { z, x, y, retina: yRaw.endsWith("@2x") } : null;
}
/** Published Arabic-label styles in the linked Mapbox account. */
export const MAP_TILE_STYLES = { streets: "aho2026/cmxcsuf3k00qr01s85i9577se", dark: "aho2026/cmxcsumm600rk01qq57lqg7q3" } as const;
