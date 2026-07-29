import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { validateCoupon } from "@/lib/coupons.server";

const BodySchema = z.object({
  code: z.string().min(1).max(32),
  subtotal: z.number().min(0).max(1_000_000),
  deliveryFee: z.number().min(0).max(10_000).optional(),
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

export const Route = createFileRoute("/api/public/coupons/validate")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json(
            { ok: false, error: "طلب غير صالح" },
            { status: 400, headers: CORS }
          );
        }

        const parsed = BodySchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "بيانات الكوبون غير صحيحة" },
            { status: 400, headers: CORS }
          );
        }

        const result = validateCoupon(parsed.data);
        return Response.json(result, { status: result.ok ? 200 : 422, headers: CORS });
      },
    },
  },
});
