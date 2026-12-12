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
export { MAP_TILE_STYLES, mapConfig, resolveMapStyle } from "../../shared/map-config";
/** Provider detail belongs only in server logs, with credentials removed. */
export function logMapFailure(operation: string, status: number, body: string, secrets: string[] = []) {
  let safe = body;
  for (const secret of secrets) if (secret) safe = safe.split(secret).join("[redacted]");
  safe = safe.replace(/(access_token|authorization|api[_-]?key|token)["\s:=]+[^\s",}&]+/gi, "$1=[redacted]")
    .replace(/Bearer\s+[^\s",}]+/gi, "Bearer [redacted]");
  console.error(`Maps ${operation} [${status}]: ${safe.slice(0, 2000)}`);
}
export function tileUnavailable(status = 502) {
  return Response.json({ error: "tile_unavailable" }, { status, headers: { "cache-control": "no-store", vary: "Authorization" } });
}
