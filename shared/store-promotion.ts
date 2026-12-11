/** One real store per two-day Egyptian-calendar slot, stable across list ordering. */
export const STORE_PROMOTION_DAYS = 2;
const DAY_MS = 86_400_000;
export type StorePromotion = { id: string; name: string; image: string; logo: string };
export function selectStorePromotion<T extends StorePromotion>(items: readonly T[], now = Date.now()): T | null {
  const valid = [...new Map(items.filter(item => item.id && item.name && /^https:\/\//.test(item.image) && /^https:\/\//.test(item.logo)).map(item => [item.id, item])).values()].sort((a, b) => a.id.localeCompare(b.id));
  if (!valid.length || !Number.isFinite(now)) return null;
  // Africa/Cairo is UTC+2 in winter / UTC+3 in summer; calendar parts avoid DST drift.
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const part = (key: string) => Number(parts.find(p => p.type === key)?.value);
  const day = Math.floor(Date.UTC(part("year"), part("month") - 1, part("day")) / DAY_MS);
  const slot = Math.floor(day / STORE_PROMOTION_DAYS);
  return valid[((slot % valid.length) + valid.length) % valid.length] ?? null;
}
