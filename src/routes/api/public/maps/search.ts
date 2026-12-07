import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { customerSession } from "@/lib/customer-session";
import { addressSuggestions } from "../../../../../shared/address-search";

const querySchema = z.object({
  q: z.string().trim().min(3).max(160),
  proximity: z.string().regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/).optional().refine((value) => {
    if (!value) return true;
    const [lng, lat] = value.split(",").map(Number);
    return typeof lat === "number" && typeof lng === "number" && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  }),
});
const headers = { "cache-control": "no-store", vary: "Authorization" };

export const Route = createFileRoute("/api/public/maps/search")({
  server: { handlers: {
    GET: async ({ request }) => {
      const session = await customerSession(request);
      if (!session.user) return Response.json({ error: "غير مصرح" }, { status: session.status, headers });
      const url = new URL(request.url);
      const parsed = querySchema.safeParse({ q: url.searchParams.get("q") ?? "", ...(url.searchParams.has("proximity") ? { proximity: url.searchParams.get("proximity") } : {}) });
      if (!parsed.success) return Response.json({ error: "بحث غير صالح" }, { status: 400, headers });
      const key = process.env["MAPBOX_API_KEY"], gateway = process.env["LOVABLE_API_KEY"];
      if (!key || !gateway) return Response.json({ error: "البحث غير متاح حاليًا" }, { status: 503, headers });
      const qs = new URLSearchParams({ country: "eg", language: "ar", autocomplete: "true", limit: "5", types: "address,poi,place,locality,neighborhood" });
      if (parsed.data.proximity) qs.set("proximity", parsed.data.proximity);
      try {
        const res = await fetch(`https://connector-gateway.lovable.dev/mapbox/geocoding/v5/mapbox.places/${encodeURIComponent(parsed.data.q)}.json?${qs}`, {
          headers: { Authorization: `Bearer ${gateway}`, "X-Connection-Api-Key": key },
          signal: AbortSignal.timeout(12000), redirect: "manual",
        });
        if (!res.ok) {
          const message = await res.text();
          console.error(`Mapbox search [${res.status}]: ${message}`);
          return Response.json({ error: "تعذر البحث عن المكان", providerStatus: res.status, message }, { status: res.status >= 400 ? res.status : 502, headers });
        }
        return Response.json({ suggestions: addressSuggestions(await res.json()) }, { headers });
      } catch {
        return Response.json({ error: "تعذر البحث عن المكان" }, { status: 503, headers });
      }
    },
  } },
});