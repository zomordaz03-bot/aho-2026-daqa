import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/public/app-content/$id/image")({
  server: { handlers: { GET: async ({ params }) => {
    const id = z.string().uuid().safeParse(params.id);
    const headers = { "cache-control": "no-store", "x-content-type-options": "nosniff" };
    if (!id.success) return new Response(null, { status: 400, headers });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    const { data } = await supabaseAdmin.from("app_content").select("image_url")
      .eq("id", id.data).eq("active", true)
      .or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gt.${now}`).maybeSingle();
    if (!data?.image_url) return new Response(null, { status: 404, headers });
    // Already-public external photos cannot be revoked; never fetch arbitrary URLs server-side.
    if (data.image_url.startsWith("https://")) return new Response(null, { status: 302, headers: { ...headers, location: data.image_url } });
    if (data.image_url.includes(":") || data.image_url.includes("..")) return new Response(null, { status: 404, headers });
    const { data: file, error } = await supabaseAdmin.storage.from("app-content").download(data.image_url);
    if (error || !file || !["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"].includes(file.type)) return new Response(null, { status: 404, headers });
    return new Response(file, { headers: { ...headers, "content-type": file.type } });
  } } },
});