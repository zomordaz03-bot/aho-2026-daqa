import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const UPSTREAM = "https://aho-psi.vercel.app/api";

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
              error: "طلب غير صالح",
              details: parsed.error.flatten().fieldErrors,
            },
            { status: 400, headers: CORS }
          );
        }

        const params = new URLSearchParams();
        if (parsed.data.q) params.set("q", parsed.data.q);
        if (parsed.data.category) params.set("category", parsed.data.category);
        if (parsed.data.type && parsed.data.type !== "all") params.set("type", parsed.data.type);
        if (parsed.data.zoneId) params.set("zoneId", parsed.data.zoneId);
        if (parsed.data.open) params.set("open", "true");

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
              { ok: false, error: "الخادم الخلفي أرجع استجابة غير صالحة" },
              { status: 502, headers: CORS }
            );
          }

          if (!upstream.ok) {
            const message =
              typeof body === "object" && body && "message" in body && typeof body.message === "string"
                ? body.message
                : "فشل جلب المتاجر من الخادم الخلفي";
            return Response.json(
              { ok: false, error: message, upstreamStatus: upstream.status },
              { status: upstream.status, headers: CORS }
            );
          }

          let items: unknown[] = [];
          if (Array.isArray(body)) {
            items = body;
          } else if (typeof body === "object" && body) {
            if ("data" in body && Array.isArray(body.data)) {
              items = body.data;
            } else if ("items" in body && Array.isArray(body.items)) {
              items = body.items;
            } else if ("stores" in body && Array.isArray(body.stores)) {
              items = body.stores;
            } else {
              return Response.json(
                { ok: false, error: "شكل استجابة المتاجر غير متوقع" },
                { status: 502, headers: CORS }
              );
            }
          } else {
            return Response.json(
              { ok: false, error: "شكل استجابة المتاجر غير متوقع" },
              { status: 502, headers: CORS }
            );
          }

          const total =
            typeof body === "object" && body && "total" in body && typeof body.total === "number"
              ? body.total
              : items.length;

          const page = parsed.data.page || 1;
          const limit = parsed.data.limit || 20;
          const safeItems = items.slice(0, limit); // upstream already filters; slice for safety

          return Response.json(
            {
              ok: true,
              data: {
                total,
                page,
                limit,
                items: safeItems,
              },
            },
            { status: 200, headers: CORS }
          );
        } catch (err) {
          return Response.json(
            {
              ok: false,
              error: "تعذر الاتصال بخادم المتاجر",
              message: err instanceof Error ? err.message : "خطأ غير معروف",
            },
            { status: 503, headers: CORS }
          );
        }
      },
    },
  },
});
