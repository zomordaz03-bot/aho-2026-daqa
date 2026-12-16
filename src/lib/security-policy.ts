import { z } from "zod";

const ID = "[A-Za-z0-9_-]{1,64}";
const RULES: Array<[RegExp, string[]]> = [
  [/^auth\/(login|register|refresh|logout|forgot-password|reset-password|verify|resend|verify-email|resend-otp|request-otp)$/, ["POST"]],
  [/^auth\/me$/, ["GET", "PATCH", "PUT"]],
  [/^auth\/oauth\/(google|apple)$/, ["POST"]],
  [/^customer\/(stores|products|categories|zones|offers|app-content)$/, ["GET"]],
  [new RegExp(`^customer/stores/${ID}(?:/products(?:/${ID})?|/reviews(?:/summary)?)?$`), ["GET"]],
  [/^customer\/checkout\/verification$/, ["GET"]],
  [/^customer\/checkout\/(request-otp|verify-otp)$/, ["POST"]],
  [/^customer\/orders$/, ["GET", "POST"]],
  [/^customer\/orders\/quote$/, ["POST"]],
  [new RegExp(`^customer/orders/${ID}$`), ["GET"]],
  [new RegExp(`^customer/orders/${ID}/(pay|cancel)$`), ["POST"]],
  [new RegExp(`^customer/orders/${ID}/review$`), ["GET", "POST"]],
  [new RegExp(`^customer/orders/${ID}/track$`), ["GET"]],
  [new RegExp(`^customer/orders/${ID}/chat$`), ["GET", "POST"]],
  [new RegExp(`^customer/orders/${ID}/chat/read$`), ["POST"]],
  [/^customer\/addresses$/, ["GET", "POST"]],
  [new RegExp(`^customer/addresses/${ID}$`), ["GET", "PATCH", "PUT", "DELETE"]],
  [new RegExp(`^customer/addresses/${ID}/default$`), ["PATCH", "PUT", "POST"]],
  [/^customer\/cart$/, ["GET", "PUT", "POST", "DELETE"]],
  [/^customer\/favorites$/, ["GET", "PUT"]],
  [/^customer\/wallet(?:\/transactions)?$/, ["GET"]],
  [new RegExp(`^customer/wallet/transactions/${ID}$`), ["GET"]],
  [/^customer\/wallet\/(topup|hold|hold\/capture|hold\/release)$/, ["POST"]],
  [/^customer\/referral$/, ["GET"]],
  [/^customer\/referrals\/redeem$/, ["POST"]],
  [/^customer\/notifications$/, ["GET"]],
  [/^customer\/notifications\/(read-all|email)$/, ["POST", "PATCH"]],
  [new RegExp(`^customer/notifications/${ID}/read$`), ["POST", "PATCH"]],
  [/^customer\/notification-preferences$/, ["GET", "PUT", "PATCH"]],
  [/^customer\/devices$/, ["POST", "DELETE"]],
  [/^customer\/group-orders$/, ["GET", "POST"]],
  [/^customer\/group-orders\/join$/, ["POST"]],
  [new RegExp(`^customer/group-orders/${ID}$`), ["GET"]],
  [new RegExp(`^customer/group-orders/${ID}/items$`), ["PUT"]],
  [new RegExp(`^customer/group-orders/${ID}/(lock|place|cancel)$`), ["POST"]],
  [/^customer\/prescriptions$/, ["POST"]],
];

export function allowedProxyRoute(path: string, method: string) {
  if (!/^[A-Za-z0-9_/-]+$/.test(path) || path.includes("//")) return false;
  return RULES.some(([pattern, methods]) => pattern.test(path) && methods.includes(method));
}

export const PLUS_PRICING = {
  single: { monthly: { price: 6900, renewal: 9900 }, yearly: { price: 59000, renewal: 89000 } },
  family: { monthly: { price: 11000, renewal: 15900 }, yearly: { price: 99000, renewal: 149000 } },
} as const;

export const paymentSchema = z.object({
  purpose: z.enum(["wallet_topup", "order", "plus_subscription"]),
  // Legacy clients may send this. It is only used for a wallet deposit.
  amountPiasters: z.number().int().min(1000).max(100_000_000).optional(),
  method: z.enum(["card", "mobile_wallet", "kiosk"]),
  reference: z.string().regex(/^aho-[a-z0-9-]{6,48}$/).optional(),
  metadata: z.object({
    orderId: z.string().regex(/^[A-Za-z0-9_-]{6,64}$/).optional(),
    plan: z.enum(["single", "family"]).optional(),
    cycle: z.enum(["monthly", "yearly"]).optional(),
    source: z.string().max(32).optional(),
    store: z.string().max(120).optional(),
    pricePiasters: z.number().optional(), renewalPricePiasters: z.number().optional(),
    trialDays: z.number().optional(),
  }).optional(),
}).strict();

export const WALLET_TOPUP_MIN = 1000; // 10 EGP
export const WALLET_TOPUP_MAX = 2_000_000; // 20,000 EGP

export function paymentTerms(p: z.infer<typeof paymentSchema>, order?: Record<string, unknown>) {
  if (p.purpose === "wallet_topup") {
    // A deposit is credited 1:1 to the caller's own wallet, so the amount is the
    // customer's choice; the server still bounds it to the allowed deposit range.
    const amount = p.amountPiasters;
    if (!amount || amount < WALLET_TOPUP_MIN || amount > WALLET_TOPUP_MAX) throw new Error("invalid deposit");
    return { amount, metadata: { source: p.metadata?.source ?? "web" } };
  }
  if (p.purpose === "plus_subscription") {
    const plan = p.metadata?.plan, cycle = p.metadata?.cycle;
    if (!plan || !cycle) throw new Error("missing plan");
    const price = PLUS_PRICING[plan][cycle];
    return { amount: price.price, metadata: { plan, cycle, pricePiasters: price.price, renewalPricePiasters: price.renewal, trialDays: 7 } };
  }
  const total = order?.["total"];
  if (!order || !Number.isSafeInteger(total) || typeof total !== "number" || total < 1000 || total > 100_000_000 ||
      order["paymentRef"] !== p.reference || !p.reference ||
      ["cancelled", "delivered"].includes(String(order["status"])) || order["paymentStatus"] === "paid") {
    throw new Error("invalid authoritative order");
  }
  return { amount: total, metadata: { orderId: p.metadata?.orderId ?? "" } };
}

export function validPaidCallback(payload: Record<string, unknown>, intent: { amount_piasters: number; currency: string; provider_reference: string | null }) {
  const amount = Number(payload["amount"] ?? payload["Amount"]);
  const currency = String(payload["currency"] ?? payload["Currency"] ?? "");
  const provider = String(payload["easykashRef"] ?? payload["EasykashRef"] ?? payload["referenceCode"] ?? "");
  return Number.isFinite(amount) && Math.round(amount * 100) === intent.amount_piasters &&
    Math.abs(amount * 100 - intent.amount_piasters) < 0.00001 && currency === intent.currency &&
    !!intent.provider_reference && provider === intent.provider_reference;
}