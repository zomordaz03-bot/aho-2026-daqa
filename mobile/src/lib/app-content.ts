import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchAppContent, type ContentItem } from "./app-content-contract";
export type { ContentItem } from "./app-content-contract";

export function appContentQuery() {
  return queryOptions({
    queryKey: ["app-content", "official-v1"],
    queryFn: () => fetchAppContent(),
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnReconnect: true,
    retry: 1,
  });
}

/** Items of one dashboard section; empty while loading/offline so callers keep built-in defaults. */
export function useAppContent(section: ContentItem["section"]): ContentItem[] {
  const q = useQuery(appContentQuery());
  return (q.isError ? [] : q.data ?? []).filter((i) => i.section === section);
}
