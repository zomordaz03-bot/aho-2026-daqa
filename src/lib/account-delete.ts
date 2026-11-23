import { api, ApiError } from "./api";
import { browserAccountGeneration } from "./account-data";
export async function deleteAccountWithPassword(password: string) {
  if (!password) throw new ApiError("كلمة المرور مطلوبة", 400);
  const generation = browserAccountGeneration();
  const original = await api<{ _id?: string; id?: string; email?: string }>("/auth/me");
  const id = original._id ?? original.id;
  if (!id || !original.email) throw new ApiError("تعذّر تنفيذ الطلب", 401);
  const result = await api<{ accessToken?: string; tokens?: { accessToken?: string } }>("/auth/login", { method: "POST", body: JSON.stringify({ email: original.email, password, client: "web" }) });
  const token = result.accessToken ?? result.tokens?.accessToken;
  if (!token) throw new ApiError("تعذّر تنفيذ الطلب", 401);
  const headers = { Authorization: `Bearer ${token}` };
  const verified = await api<{ _id?: string; id?: string }>("/auth/me", { headers });
  if ((verified._id ?? verified.id) !== id || generation !== browserAccountGeneration()) throw new ApiError("تعذّر تنفيذ الطلب", 403);
  await api("/customer/account", { method: "DELETE", headers, body: JSON.stringify({ password }) });
}