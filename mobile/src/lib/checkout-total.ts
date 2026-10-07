/**
 * Final amount shown on checkout, in piasters.
 * The server quote is requested WITHOUT the tip, so the tip is always added
 * exactly once here — never zero times, never twice.
 */
export function checkoutTotal(input: {
  quoteTotal?: number | null;
  subtotal: number;
  delivery: number;
  discount: number;
  tip: number;
  /** Self pickup: no rider, so no delivery fee and no tip — same as the website. */
  pickup?: boolean;
}): number {
  if (input.pickup) return Math.max(0, Math.round(input.subtotal - input.discount));
  const tip = Math.max(0, Math.round(input.tip || 0));
  const base =
    typeof input.quoteTotal === "number" && Number.isFinite(input.quoteTotal)
      ? input.quoteTotal
      : input.subtotal + input.delivery - input.discount;
  return Math.max(0, Math.round(base)) + tip;
}

/** Payment reference the backend requires on card orders (same shape as the website). */
export function newPaymentRef(now = Date.now(), rand = Math.random): string {
  const r = Array.from({ length: 8 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(rand() * 36)]).join("");
  return `aho-${now.toString(36)}-${r}`;
}
