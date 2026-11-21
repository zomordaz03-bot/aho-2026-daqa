import { errorText } from "./api";
// AHO Plus — same /api/plus endpoint as the website, called natively from the app.
import { auth } from "./api";
import { MAPS_PROXY_URL } from "./maps";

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
  const token = auth.get()?.accessToken;
  const res = await fetch(`${MAPS_PROXY_URL}/api/plus`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const body = (await res.json().catch(() => null)) as { ok?: boolean; data?: PlusSubscription | null; error?: string } | null;
  if (!res.ok || !body?.ok) throw new Error(errorText(body, "تعذر إتمام العملية"));
  return body.data ?? null;
}

export const plusApi = {
  get: () => call({ method: "GET" }),
  subscribe: (plan: PlusPlan, cycle: PlusCycle) => {
    const p = PLUS_PRICES[plan][cycle];
    return call({
      method: "POST",
      body: JSON.stringify({
        plan,
        cycle,
        pricePiasters: p.intro * 100,
        renewalPricePiasters: p.then * 100,
        trialDays: PLUS_TRIAL_DAYS,
      }),
    });
  },
  setAutoRenew: (autoRenew: boolean) => call({ method: "PATCH", body: JSON.stringify({ autoRenew }) }),
  cancel: () => call({ method: "DELETE" }),
};

export function isPlusActive(s: PlusSubscription | null | undefined) {
  return s?.status === "trialing" || s?.status === "active" || s?.status === "past_due";
}

export function plusDate(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" }) : "—";
}
