// تطبيق نتيجة عملية دفع ناجحة (شحن محفظة / اشتراك / دفع طلب) مرة واحدة فقط.
import { api } from "@/lib/api";
import { claimIntent, fetchPendingIntents, type PaymentIntent } from "@/lib/easykash";
import { topUpWallet } from "@/lib/wallet";
import { plusApi, type PlusPlan, type PlusCycle } from "@/lib/plus";

export async function applyIntent(intent: PaymentIntent): Promise<string> {
  const meta = intent.metadata ?? {};

  if (intent.purpose === "wallet_topup") {
    await topUpWallet(intent.amountPiasters, "easykash", intent.reference);
    return "تم شحن رصيد AHO Pay";
  }

  if (intent.purpose === "plus_subscription") {
    await plusApi.subscribe({
      plan: (meta["plan"] as PlusPlan) ?? "single",
      cycle: (meta["cycle"] as PlusCycle) ?? "monthly",
      pricePiasters: Number(meta["pricePiasters"] ?? intent.amountPiasters),
      renewalPricePiasters: Number(meta["renewalPricePiasters"] ?? intent.amountPiasters),
      trialDays: Number(meta["trialDays"] ?? 0),
      reference: intent.reference,
      method: intent.paymentMethod ?? "card",
    });
    return "تم تفعيل اشتراك AHO Plus";
  }

  const orderId = meta["orderId"] ? String(meta["orderId"]) : null;
  if (orderId) {
    // عقد الباك اند: { paymentRef, method } — card | wallet | kiosk | cash
    const method =
      intent.paymentMethod === "mobile_wallet"
        ? "wallet"
        : (intent.paymentMethod ?? "card");
    await api(`/customer/orders/${orderId}/pay`, {
      method: "POST",
      headers: { "Idempotency-Key": `pay-${orderId}` },
      body: JSON.stringify({ paymentRef: intent.reference, method }),
    }).catch(() => null);
  }
  return "تم دفع طلبك بنجاح";
}

/**
 * بيلقط أي عملية اتأكّد دفعها من البوابة والعميل لسه مرجعش لصفحة النتيجة
 * (زي الدفع من تطبيق المحفظة) وبيطبّقها. بيرجّع رسائل النجاح.
 */
export async function settlePendingPayments(): Promise<
  { reference: string; text: string; intent: PaymentIntent }[]
> {
  const pending = await fetchPendingIntents().catch(() => []);
  const done: { reference: string; text: string; intent: PaymentIntent }[] = [];
  for (const intent of pending) {
    const claimed = await claimIntent(intent.reference).catch(() => null);
    if (!claimed) continue; // اتطبّقت قبل كده من تبويب تاني
    const text = await applyIntent(claimed).catch(() => null);
    if (text) done.push({ reference: claimed.reference, text, intent: claimed });
  }
  return done;
}
