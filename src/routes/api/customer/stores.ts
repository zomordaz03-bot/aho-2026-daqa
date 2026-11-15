import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { PRODUCTION_API_URL as UPSTREAM } from "@/lib/backend-config";

const SearchSchema = z.object({
  q: z.string().max(120, "نص البحث طويل جداً").optional(),
  category: z.string().max(60, "اسم التصنيف طويل جداً").optional(),
  type: z.string().max(40).optional(),
  zoneId: z.string().max(80).optional(),
  open: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).max(100).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20).optional(),
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, authorization",
};

export const Route = createFileRoute("/api/customer/stores")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const raw = Object.fromEntries(url.searchParams);

        const parsed = SearchSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            {
              ok: false,
              message: "طلب غير صالح",
              details: parsed.error.flatten().fieldErrors,
            },
            { status: 400, headers: CORS },
          );
        }

        const params = new URLSearchParams();
        // Upstream crashes with 500 on `?q=`; the supported param is `search`.
        if (parsed.data.q) params.set("search", parsed.data.q);
        if (parsed.data.category) params.set("category", parsed.data.category);
        if (parsed.data.type && parsed.data.type !== "all") params.set("type", parsed.data.type);
        if (parsed.data.zoneId) params.set("zoneId", parsed.data.zoneId);
        if (parsed.data.open) params.set("open", "true");
        params.set("page", String(parsed.data.page ?? 1));
        params.set("limit", String(parsed.data.limit ?? 20));

        const target = `${UPSTREAM}/customer/stores?${params.toString()}`;

        const headers = new Headers();
        const accept = request.headers.get("accept");
        if (accept) headers.set("accept", accept);
        const auth = request.headers.get("authorization");
        if (auth) headers.set("authorization", auth);
        const cookie = request.headers.get("cookie");
        if (cookie) headers.set("cookie", cookie);

        try {
          const upstream = await fetch(target, { headers, redirect: "manual" });
          const text = await upstream.text();

          let body: unknown;
          try {
            body = JSON.parse(text);
          } catch {
            return Response.json(
              { ok: false, message: "الخادم الخلفي أرجع استجابة غير صالحة" },
              { status: 502, headers: CORS },
            );
          }

          if (!upstream.ok) {
            const message =
              typeof body === "object" &&
              body &&
              "message" in body &&
              typeof body.message === "string"
                ? body.message
                : "فشل جلب المتاجر من الخادم الخلفي";
            return Response.json(
              { ok: false, message, upstreamStatus: upstream.status },
              { status: upstream.status, headers: CORS },
            );
          }

          // Contract: { ok, data: { stores, page, limit, total } }.
          // Older shapes (bare array / data array / items) stay supported.
          type Bag = Record<string, unknown>;
          const root = (typeof body === "object" && body ? (body as Bag) : {}) as Bag;
          const dataBag = (
            typeof root.data === "object" && root.data ? (root.data as Bag) : {}
          ) as Bag;

          const pickArray = (...vals: unknown[]) =>
            vals.find((v): v is unknown[] => Array.isArray(v));

          const items = pickArray(
            dataBag.stores,
            root.stores,
            root.data,
            dataBag.items,
            root.items,
          );

          if (!items) {
            return Response.json(
              { ok: false, message: "شكل استجابة المتاجر غير متوقع" },
              { status: 502, headers: CORS },
            );
          }

          const num = (...vals: unknown[]) => vals.find((v): v is number => typeof v === "number");

          const total = num(dataBag.total, root.total) ?? items.length;
          const page = num(dataBag.page, root.page) ?? parsed.data.page ?? 1;
          const limit = num(dataBag.limit, root.limit) ?? parsed.data.limit ?? 20;

          return Response.json(
            {
              ok: true,
              data: {
                total,
                page,
                limit,
                items,
                stores: items,
              },
            },
            { status: 200, headers: CORS },
          );
        } catch (err) {
          return Response.json(
            {
              ok: false,
              message: "تعذر الاتصال بخادم المتاجر",
              detail: err instanceof Error ? err.message : "خطأ غير معروف",
            },
            { status: 503, headers: CORS },
          );
        }
      },
    },
  },
});
