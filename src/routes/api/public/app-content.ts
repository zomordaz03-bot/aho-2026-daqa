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

        // Images live in a private bucket; hand out week-long signed links.
        const paths = (data ?? []).map((r) => r.image_url).filter((p): p is string => !!p && !p.startsWith("http"));
        const signed = new Map<string, string>();
        if (paths.length) {
          const { data: urls } = await supabaseAdmin.storage.from("app-content").createSignedUrls(paths, 60 * 60 * 24 * 7);
          urls?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl));
        }
        const items = (data ?? []).map((r) => ({
          id: r.id,
          section: r.section,
          title: r.title,
          image: r.image_url ? (r.image_url.startsWith("http") ? r.image_url : signed.get(r.image_url) ?? null) : null,
          storeId: r.store_id,
          storeName: r.store_name,
          price: r.price_piasters,
          oldPrice: r.old_price_piasters,
          endsAt: r.ends_at,
        }));
        return Response.json(
          { ok: true, data: { items } },
          { headers: { "cache-control": "public, max-age=60" } },
        );
      },
    },
  },
});
