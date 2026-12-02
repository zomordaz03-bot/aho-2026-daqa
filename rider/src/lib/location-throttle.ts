/** Battery-friendly live tracking: send at most every 5 s, only after moving 15 m,
 *  with a 10 s heartbeat so the customer's map never looks frozen while riding slowly. */
export const SEND_MIN_INTERVAL_MS = 5_000;
export const SEND_MAX_INTERVAL_MS = 10_000;
export const SEND_MIN_DISTANCE_M = 15;
export function shouldSendLocation(last: { at: number } | null, now: number, movedMeters: number): boolean {
  if (!last) return true;
  const elapsed = now - last.at;
  if (elapsed < SEND_MIN_INTERVAL_MS) return false;
  return movedMeters >= SEND_MIN_DISTANCE_M || elapsed >= SEND_MAX_INTERVAL_MS;
}
