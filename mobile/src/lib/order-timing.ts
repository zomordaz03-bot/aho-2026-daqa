/**
 * Honest delivery timing: the "on time" badge and the "arrived early" line are shown only
 * when the server sent the promised arrival time. Nothing is claimed without it.
 */
export type Punctuality = "early" | "on_time" | "late" | "unknown";

const minutesBetween = (a: Date, b: Date) => Math.round((a.getTime() - b.getTime()) / 60000);

/** While the order is on its way: will the live ETA still meet the promise? */
export function liveTiming(promisedAt: string | undefined, etaMinutes: number | null | undefined, now = new Date()): Punctuality {
  if (!promisedAt || etaMinutes == null) return "unknown";
  const promised = new Date(promisedAt);
  if (Number.isNaN(promised.getTime())) return "unknown";
  const expected = new Date(now.getTime() + etaMinutes * 60000);
  return minutesBetween(expected, promised) > 5 ? "late" : "on_time";
}

/** After delivery: early by N minutes, on time, or late (never shown as a boast). */
export function deliveredTiming(promisedAt?: string, deliveredAt?: string): { kind: Punctuality; minutes: number } {
  if (!promisedAt || !deliveredAt) return { kind: "unknown", minutes: 0 };
  const promised = new Date(promisedAt);
  const delivered = new Date(deliveredAt);
  if (Number.isNaN(promised.getTime()) || Number.isNaN(delivered.getTime())) return { kind: "unknown", minutes: 0 };
  const early = minutesBetween(promised, delivered);
  if (early >= 3) return { kind: "early", minutes: early };
  if (early >= -2) return { kind: "on_time", minutes: 0 };
  return { kind: "late", minutes: -early };
}

/** "9:25م" style clock time, Latin digits like the rest of the app. */
export function clockTime(d: Date): string {
  let h = d.getHours();
  const m = d.getMinutes();
  const pm = h >= 12;
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")}${pm ? "م" : "ص"}`;
}

/** Arrival window as clock times, e.g. "9:25م - 9:40م". */
export function arrivalWindow(etaMinutes: number, now = new Date(), spread = 10): string {
  const from = new Date(now.getTime() + Math.max(1, etaMinutes) * 60000);
  const to = new Date(from.getTime() + spread * 60000);
  return `${clockTime(from)} - ${clockTime(to)}`;
}
