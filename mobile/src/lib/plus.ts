import { api } from "./api";
// AHO Plus — same /api/plus endpoint as the website, called natively from the app.

export type PlusPlan = "single" | "family";
export type PlusCycle = "monthly" | "yearly";
export type PlusSubscription = {
  plan: PlusPlan;
  cycle: PlusCycle;
  status: "none" | "trialing" | "active" | "past_due" | "cancelled";
  autoRenew: boolean;
  pricePiasters: number;
  renewalPricePiasters: number;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
};

export const PLUS_TRIAL_DAYS = 7;

/** Prices in EGP — must match the website AHO Plus page. */
export const PLUS_PRICES: Record<PlusPlan, Record<PlusCycle, { intro: number; then: number }>> = {
  family: { monthly: { intro: 110, then: 159 }, yearly: { intro: 990, then: 1490 } },
  single: { monthly: { intro: 69, then: 99 }, yearly: { intro: 590, then: 890 } },
};

async function call(init: RequestInit): Promise<PlusSubscription | null> {
  return api<PlusSubscription | null>("/api/plus", { ...init, destination: "bridge" });
}

export const plusApi = {
  get: () => call({ method: "GET" }),
  subscribe: (reference: string) => call({ method: "POST", body: JSON.stringify({ reference }) }),
  setAutoRenew: (autoRenew: boolean) => call({ method: "PATCH", body: JSON.stringify({ autoRenew }) }),
  cancel: () => call({ method: "DELETE" }),
};

export function isPlusActive(s: PlusSubscription | null | undefined) {
  return !!s && (s.status === "trialing" || s.status === "active") && !!s.currentPeriodEnd && Date.parse(s.currentPeriodEnd) > Date.now();
}

export function plusDate(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" }) : "—";
}
