/** Client URL checks are defense in depth; upstream authorization still owns data. */
export function officialPageUrl(value: unknown): boolean {
  if (typeof value !== "string" || /[\\\u0000-\u0020]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && ["www.aho-eg.com", "aho-eg.com"].includes(url.hostname);
  } catch { return false; }
}
export const MIN_PASSWORD_LENGTH = 8;
export const validNewPassword = (password: string) => password.length >= MIN_PASSWORD_LENGTH;

export function orderPaymentRequest(id: string, body: { status?: string; method?: string; amount?: number; tip?: number }) {
  return {
    path: `/customer/orders/${encodeURIComponent(id)}/pay`,
    method: "POST" as const,
    headers: { "Idempotency-Key": `pay-${id}` },
    // "paid" is a verification request, never evidence of settlement.
    body: { paymentMethod: body.method ?? "cash", ...(body.tip === undefined ? {} : { tip: body.tip }) },
  };
}