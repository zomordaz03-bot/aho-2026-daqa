import { queryOptions, useQuery } from "@tanstack/react-query";
import { MAPS_PROXY_URL } from "./maps";

/** Home content managed from the AHO content dashboard (/admin on the website). */
export type ContentItem = {
  id: string;
  section: "discover" | "launch_ad" | "featured_store" | "flash_deal";
  title: string;
  image: string | null;
  storeId: string | null;
  storeName: string | null;
  price: number | null;
  oldPrice: number | null;
  endsAt: string | null;
};

export function appContentQuery() {
  return queryOptions({
    queryKey: ["app-content"],
    queryFn: async (): Promise<ContentItem[]> => {
      const res = await fetch(`${MAPS_PROXY_URL}/api/public/app-content`, { headers: { Accept: "application/json" } });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; data?: { items?: ContentItem[] } } | null;
      if (!res.ok || !body?.ok) throw new Error("content unavailable");
      return body.data?.items ?? [];
    },
    staleTime: 60_000,
    retry: 1,
  });
}

/** Items of one dashboard section; empty while loading/offline so callers keep built-in defaults. */
export function useAppContent(section: ContentItem["section"]): ContentItem[] {
  const q = useQuery(appContentQuery());
  return (q.data ?? []).filter((i) => i.section === section);
}
