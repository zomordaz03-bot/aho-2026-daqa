import { errorText } from "./api";
import { auth } from "./api";
import { MAPS_PROXY_URL } from "./maps";

/**
 * EasyKash hosted checkout, shared with the website: the AHO web server
 * creates the payment session (keys stay server-side) and returns the
 * gateway page URL. The app opens it and then polls the payment status.
 */
export type EasyKashMethod = "card" | "mobile_wallet" | "kiosk";
export type IntentStatus = "pending" | "paid" | "failed" | "claimed";

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = auth.get()?.accessToken;
  const res = await fetch(`${MAPS_PROXY_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const body = (await res.json().catch(() => null)) as { ok?: boolean; data?: T; error?: string } | null;
  if (!res.ok || !body?.ok) throw new Error(errorText(body, "تعذر إتمام عملية الدفع"));
  return body.data as T;
}

export function createOrderPayment(input: {
  orderId: string;
  amountPiasters: number;
  method: EasyKashMethod;
  reference: string;
}) {
  return call<{ reference: string; redirectUrl: string }>("/api/payments/easykash", {
    method: "POST",
    body: JSON.stringify({
      purpose: "order",
      method: input.method,
      reference: input.reference,
      metadata: { orderId: input.orderId, source: "mobile" },
    }),
  });
}

export function fetchPaymentStatus(reference: string) {
  return call<{ status: IntentStatus }>(`/api/payments/easykash?reference=${encodeURIComponent(reference)}`);
}

export function claimPayment(reference: string) {
  return call<{ status: IntentStatus }>("/api/payments/easykash", {
    method: "PUT",
    body: JSON.stringify({ reference }),
  });
}

/** AHO Pay top-up through the same EasyKash gateway the website uses. */
export function createWalletTopup(input: { amountPiasters: number; method: EasyKashMethod; reference: string }) {
  return call<{ reference: string; redirectUrl: string }>("/api/payments/easykash", {
    method: "POST",
    body: JSON.stringify({
      purpose: "wallet_topup",
      amountPiasters: input.amountPiasters,
      method: input.method,
      reference: input.reference,
      metadata: { source: "mobile" },
    }),
  });
}

export function createPlusPayment(input: { plan: "single" | "family"; cycle: "monthly" | "yearly"; method: EasyKashMethod; reference: string }) {
  return call<{ reference: string; redirectUrl: string }>("/api/payments/easykash", {
    method: "POST", body: JSON.stringify({ purpose: "plus_subscription", method: input.method,
      reference: input.reference, metadata: { plan: input.plan, cycle: input.cycle } }),
  });
}
