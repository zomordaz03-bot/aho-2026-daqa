import { createFileRoute } from "@tanstack/react-router";

// Public feed of dashboard-managed mobile content (discover posters, launch ads,
// featured stores, flash deals). Returns only active, in-schedule rows — no private data.
export const Route = createFileRoute("/api/public/app-content")({
  server: {
    handlers: {
      GET: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const now = new Date().toISOString();
        const { data, error } = await supabaseAdmin
          .from("app_content")
          .select("id,section,title,image_url,store_id,store_name,price_piasters,old_price_piasters,sort_order,starts_at,ends_at")
          .eq("active", true)
          .or(`starts_at.is.null,starts_at.lte.${now}`)
          .or(`ends_at.is.null,ends_at.gt.${now}`)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false });
        if (error) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });

        const items = (data ?? []).map((r) => ({
          id: r.id,
          section: r.section,
          title: r.title,
          image: r.image_url ? `/api/public/app-content/${r.id}/image` : null,
          storeId: r.store_id,
          storeName: r.store_name,
          price: r.price_piasters,
          oldPrice: r.old_price_piasters,
          endsAt: r.ends_at,
        }));
        return Response.json(
          { ok: true, data: { items } },
          { headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
