import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { PRODUCTION_API_URL as UPSTREAM } from "@/lib/backend-config";

const itemSchema = z.object({
  productId: z.string().max(64),
  storeId: z.string().max(64),
  name: z.string().max(200),
  price: z.number().finite(),
  quantity: z.number().int().min(1).max(999),
  image: z.string().max(1000).optional(),
  selectedOptions: z.array(z.string().max(200)).max(50),
  extraPrice: z.number().finite(),
});

const cartSchema = z.object({
  storeId: z.string().max(64).nullable(),
  items: z.array(itemSchema).max(100),
  updatedAt: z.number().optional(),
});

/** Resolves the AHO customer id from the caller's bearer token via /auth/me. */
async function resolveUser(request: Request): Promise<string | null> {
  const auth = request.headers.get("authorization");
  const cookie = request.headers.get("cookie");
  if (!auth && !cookie) return null;

  const headers = new Headers({ accept: "application/json" });
  if (auth) headers.set("authorization", auth);
  if (cookie) headers.set("cookie", cookie);

  try {
    const res = await fetch(`${UPSTREAM}/auth/me`, { headers });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      data?: { _id?: string; id?: string };
      _id?: string;
      id?: string;
    } | null;
    const u = (body as { data?: { _id?: string; id?: string } })?.data ?? body;
    const id =
      (u as { _id?: string; id?: string } | null)?._id ?? (u as { id?: string } | null)?.id;
    return id ? String(id) : null;
  } catch {
    return null;
  }
}

/** Blocks cross-site cookie-authenticated writes (CSRF). Bearer-token callers are unaffected. */
function isCrossSiteWrite(request: Request): boolean {
  const origin = request.headers.get("origin");
  const self = new URL(request.url).origin;
  if (origin && origin !== self) return true;
  if (request.headers.get("authorization")) return false;
  if (origin === self) return false;
  const site = request.headers.get("sec-fetch-site");
  return site !== "same-origin";
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

export const Route = createFileRoute("/api/cart")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const userId = await resolveUser(request);
        if (!userId) return json({ ok: false, error: "غير مصرح" }, 401);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("user_carts")
          .select("payload, updated_at")
          .eq("external_user_id", userId)
          .maybeSingle();

        if (error) return json({ ok: false, error: "تعذر تحميل السلة" }, 500);
        if (!data) return json({ ok: true, data: null });

        const parsed = cartSchema.safeParse(data.payload);
        return json({
          ok: true,
          data: parsed.success ? parsed.data : null,
          updatedAt: data.updated_at,
        });
      },

      PUT: async ({ request }) => {
        if (isCrossSiteWrite(request)) return json({ ok: false, error: "طلب غير مسموح" }, 403);
        const userId = await resolveUser(request);
        if (!userId) return json({ ok: false, error: "غير مصرح" }, 401);

        const raw = await request.json().catch(() => null);
        const parsed = cartSchema.safeParse(raw);
        if (!parsed.success) {
          return json({ ok: false, error: "بيانات السلة غير صالحة" }, 400);
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("user_carts").upsert(
          {
            external_user_id: userId,
            payload: parsed.data,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "external_user_id" },
        );

        if (error) return json({ ok: false, error: "تعذر حفظ السلة" }, 500);
        return json({ ok: true });
      },

      DELETE: async ({ request }) => {
        if (isCrossSiteWrite(request)) return json({ ok: false, error: "طلب غير مسموح" }, 403);
        const userId = await resolveUser(request);
        if (!userId) return json({ ok: false, error: "غير مصرح" }, 401);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin.from("user_carts").delete().eq("external_user_id", userId);
        return json({ ok: true });
      },
    },
  },
});
