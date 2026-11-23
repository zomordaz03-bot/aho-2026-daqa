// AHO Plus subscription client helpers.
import { useQuery } from "@tanstack/react-query";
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
  return !!sub && (sub.status === "trialing" || sub.status === "active") && !!sub.currentPeriodEnd && Date.parse(sub.currentPeriodEnd) > Date.now();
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

/** ---------- Plus delivery benefit ---------- */

/**
 * الحد الأدنى للطلب علشان التوصيل يبقى مجاني لمشتركي AHO Plus (بالقروش).
 * فردي: من 150 جنيه · عائلي: من 100 جنيه.
 */
export const PLUS_FREE_DELIVERY_MIN: Record<PlusPlan, number> = {
  single: 15000,
  family: 10000,
};

/** أقصى مبلغ توصيل بيتغطيه الاشتراك على الطلب الواحد (بالقروش). */
export const PLUS_DELIVERY_CAP = 3000;

export type PlusDeliveryBenefit = {
  /** المشترك مستحق الخصم على الطلب ده. */
  applied: boolean;
  /** قيمة الخصم على رسوم التوصيل بالقروش. */
  discount: number;
  /** الحد الأدنى المطلوب للطلب. */
  minSubtotal: number;
  /** الفاضل لحد ما يستحق التوصيل المجاني (0 لو مستحق). */
  remaining: number;
  plan: PlusPlan | null;
};

export function plusDeliveryBenefit(input: {
  sub?: PlusSubscription | null;
  subtotal: number;
  deliveryFee: number;
}): PlusDeliveryBenefit {
  const { sub, subtotal, deliveryFee } = input;
  const plan = sub?.plan ?? null;
  if (!isPlusActive(sub) || !plan) {
    return { applied: false, discount: 0, minSubtotal: 0, remaining: 0, plan: null };
  }
  const minSubtotal = PLUS_FREE_DELIVERY_MIN[plan];
  if (subtotal < minSubtotal) {
    return { applied: false, discount: 0, minSubtotal, remaining: minSubtotal - subtotal, plan };
  }
  return {
    applied: deliveryFee > 0,
    discount: Math.min(deliveryFee, PLUS_DELIVERY_CAP),
    minSubtotal,
    remaining: 0,
    plan,
  };
}

/** حالة اشتراك المستخدم — بتُستخدم في السلة والدفع لحساب رسوم التوصيل. */
export function usePlusSubscription() {
  return useQuery({
    queryKey: PLUS_QUERY_KEY,
    queryFn: async () => {
      try {
        return await plusApi.get();
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
    retry: false,
  });
}
