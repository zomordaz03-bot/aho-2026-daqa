import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const recoveryCodeSchema = z.string().trim().regex(/^\d{6}$/);
export const recoveryPasswordSchema = z.string().min(8);

async function recoveryRequest(path: string, payload: object) {
  // Recovery is public: do not attach or refresh a saved account's credentials.
  const response = await fetch(`/api/proxy/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    credentials: "omit",
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body || body.ok === false || body.success === false) {
    throw new Error(body?.message || (typeof body?.error === "string" ? body.error : null) || "تعذر إكمال الطلب. حاول مرة أخرى.");
  }
  return body.data ?? body;
}

export async function requestPasswordCode(email: string) {
  const result = await recoveryRequest("forgot-password", { email: emailSchema.parse(email) });
  return {
    expiresInSeconds: typeof result.expiresInSeconds === "number" ? result.expiresInSeconds : undefined,
    resendAfterSeconds: typeof result.resendAfterSeconds === "number" ? result.resendAfterSeconds : 45,
  };
}

export async function resetPasswordWithCode(email: string, code: string, newPassword: string) {
  await recoveryRequest("reset-password", {
    email: emailSchema.parse(email),
    code: recoveryCodeSchema.parse(code),
    newPassword: recoveryPasswordSchema.parse(newPassword),
  });
}