// AHO Plus subscription client helpers.
export type PlusPlan = "single" | "family";
export type PlusCycle = "monthly" | "yearly";
export type PlusStatus = "none" | "trialing" | "active" | "past_due" | "cancelled";

export type PlusSubscription = {
  plan: PlusPlan;
  cycle: PlusCycle;
  status: PlusStatus;
  autoRenew: boolean;
  pricePiasters: number;
  renewalPricePiasters: number;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelledAt: string | null;
  lastEvent: string | null;
};

export const PLUS_QUERY_KEY = ["plus", "subscription"] as const;

const AUTH_STORAGE_KEY = "aho_auth_tokens";

function authHeaders(): HeadersInit {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
      const token = raw ? (JSON.parse(raw) as { accessToken?: string }).accessToken : null;
      if (token) headers["Authorization"] = `Bearer ${token}`;
    } catch {
      // ignore
    }
  }
  return headers;
}

async function call(init: RequestInit): Promise<PlusSubscription | null> {
  const res = await fetch("/api/plus", {
    credentials: "include",
    headers: authHeaders(),
    ...init,
  });
  const body = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: PlusSubscription | null;
    error?: string;
  } | null;
  if (!res.ok || !body?.ok) throw new Error(body?.error || "تعذر إتمام العملية");
  return body.data ?? null;
}

export const plusApi = {
  get: () => call({ method: "GET" }),
  subscribe: (payload: {
    plan: PlusPlan;
    cycle: PlusCycle;
    pricePiasters: number;
    renewalPricePiasters: number;
    trialDays: number;
    reference?: string;
    method?: string;
  }) => call({ method: "POST", body: JSON.stringify(payload) }),
  setAutoRenew: (autoRenew: boolean) =>
    call({ method: "PATCH", body: JSON.stringify({ autoRenew }) }),
  cancel: () => call({ method: "DELETE" }),
};

export function isPlusActive(sub: PlusSubscription | null | undefined) {
  return sub?.status === "trialing" || sub?.status === "active" || sub?.status === "past_due";
}

export function plusStatusLabel(sub: PlusSubscription | null | undefined) {
  switch (sub?.status) {
    case "trialing":
      return "تجربة مجانية";
    case "active":
      return "مُفعّل";
    case "past_due":
      return "الدفع متعثر";
    case "cancelled":
      return "ملغي";
    default:
      return "غير مشترك";
  }
}

export function formatPlusDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
