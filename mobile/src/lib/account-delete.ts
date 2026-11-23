import { api, ApiError } from "./api";
import { extractTokens } from "./otp";
import { accountGeneration } from "./storage";

/** Require a fresh password proof for the same account; never store its password. */
export async function deleteAccountWithPassword(password: string) {
  if (!password) throw new ApiError("كلمة المرور مطلوبة", 400);
  const generation = accountGeneration();
  const original = await api<{ _id?: string; id?: string; email?: string }>("/auth/me");
  const id = original._id ?? original.id;
  if (!id || !original.email) throw new ApiError("تعذّر تنفيذ الطلب", 401);
  const result = await api("/auth/login", {
    method: "POST", retry: false, authenticated: false,
    body: JSON.stringify({ email: original.email, password, client: "mobile" }),
  });
  const tokens = extractTokens(result);
  if (!tokens?.accessToken) throw new ApiError("تعذّر تنفيذ الطلب", 401);
  const headers = { Authorization: `Bearer ${tokens.accessToken}` };
  const verified = await api<{ _id?: string; id?: string }>("/auth/me", { headers, retry: false });
  if ((verified._id ?? verified.id) !== id || generation !== accountGeneration()) throw new ApiError("تعذّر تنفيذ الطلب", 403);
  // Upstream must independently enforce recent authentication/password proof too.
  await api("/customer/account", { method: "DELETE", headers, retry: false, body: JSON.stringify({ password }) });
}