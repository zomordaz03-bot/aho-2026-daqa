/** Only the official quote decides eligibility; differing zone IDs prove nothing. */
export function orderAvailabilityReason(input: {
  required: boolean;
  fetching: boolean;
  verified: boolean;
  error: unknown;
}): string | null {
  if (!input.required) return null;
  if (input.fetching) return "جاري التأكد من إمكانية تنفيذ الطلب";
  if (input.error) return orderAvailabilityError(input.error);
  if (!input.verified) return "تعذّر التأكد من إمكانية تنفيذ الطلب. جرّب تاني.";
  return null;
}

export function orderAvailabilityError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/منطقة المتجر|خارج نطاق التوصيل|لا يخدم|لا يوصل|STORE_ZONE|ZONE_UNAVAILABLE|OUT_OF_DELIVERY|delivery.*(unavailable|outside)|store.*zone.*(unavailable|inactive)/i.test(message)) {
    return "التوصيل من المتجر ده مش متاح حالياً للعنوان المختار. غيّر العنوان أو جرّب تاني.";
  }
  return message || "تعذّر التأكد من إمكانية تنفيذ الطلب. جرّب تاني.";
}

/** Call immediately before any upload, payment hold or order write. */
export async function requireFreshOrderQuote<T extends { unavailableItems?: unknown[] }>(check: () => Promise<{ data?: T; error: unknown }>): Promise<T> {
  const result = await check();
  if (result.error) throw new Error(orderAvailabilityError(result.error));
  if (!result.data) throw new Error("تعذّر التأكد من إمكانية تنفيذ الطلب. جرّب تاني.");
  if (result.data.unavailableItems?.length) throw new Error("شيل الأصناف غير المتاحة من السلة علشان تكمل");
  return result.data;
}