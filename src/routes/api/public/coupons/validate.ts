import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { validateCoupon } from "@/lib/coupons.server";

import { PRODUCTION_API_URL as UPSTREAM } from "@/lib/backend-config";

const BodySchema = z.object({
  code: z.string().min(1).max(32),
  subtotal: z.number().min(0).max(100_000_000),
  deliveryFee: z.number().min(0).max(1_000_000).optional(),
  storeId: z.string().max(64).optional(),
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, authorization",
};

type UpstreamOk = {
  code?: string;
  label?: string;
  discount?: number;
  deliveryDiscount?: number;
  freeDelivery?: boolean;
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
            { status: 400, headers: CORS },
          );
        }

        const parsed = BodySchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "بيانات الكوبون غير صحيحة" },
            { status: 400, headers: CORS },
          );
        }

        const input = parsed.data;
        const deliveryFee = input.deliveryFee ?? 0;

        // Preferred path: the backend owns coupon rules, dates and usage limits.
        const headers = new Headers({
          "content-type": "application/json",
          accept: "application/json",
        });
        const auth = request.headers.get("authorization");
        if (auth) headers.set("authorization", auth);
        const cookie = request.headers.get("cookie");
        if (cookie) headers.set("cookie", cookie);

        try {
          const res = await fetch(`${UPSTREAM}/customer/coupons/validate`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              code: input.code.trim().toUpperCase(),
              subtotal: Math.round(input.subtotal),
              deliveryFee: Math.round(deliveryFee),
              ...(input.storeId ? { storeId: input.storeId } : {}),
            }),
          });

          const body = (await res.json().catch(() => null)) as {
            ok?: boolean;
            data?: UpstreamOk;
            message?: string;
            reason?: string;
          } | null;

          // Only a real business rejection (422 / stable reason) is final;
          // auth or infrastructure errors fall through to the local rules.
          if (body && body.ok === false && (res.status === 422 || body.reason)) {
            return Response.json(
              {
                ok: false,
                reason: body.reason,
                error: body.message || "كود الخصم غير صحيح",
              },
              { status: 422, headers: CORS },
            );
          }

          if (res.ok && body?.ok && body.data) {
            const d = body.data;
            const discount = Math.max(0, Math.round(d.discount ?? 0));
            const deliveryDiscount = Math.min(
              deliveryFee,
              Math.max(0, Math.round(d.deliveryDiscount ?? (d.freeDelivery ? deliveryFee : 0))),
            );
            return Response.json(
              {
                ok: true,
                code: d.code || input.code.toUpperCase(),
                label: d.label || "كود خصم",
                discount,
                deliveryDiscount,
                freeDelivery: Boolean(d.freeDelivery),
                total: Math.max(0, input.subtotal - discount + deliveryFee - deliveryDiscount),
              },
              { status: 200, headers: CORS },
            );
          }
        } catch {
          // fall through to the local rules below
        }

        // Fallback only when the backend is unreachable / not deployed yet.
        const result = validateCoupon({ ...input, deliveryFee });
        return Response.json(result, { status: result.ok ? 200 : 422, headers: CORS });
      },
    },
  },
});
