/** Request original-detail renditions only from hosts with a known image contract. */
export function clearImageUrl(uri: string): string {
  try {
    const url = new URL(uri);
    if (url.hostname === "images.unsplash.com" || url.hostname === "plus.unsplash.com") {
      const width = Number(url.searchParams.get("w"));
      if (width > 0 && width < 1600) url.searchParams.set("w", "1600");
      const quality = Number(url.searchParams.get("q"));
      if (quality > 0 && quality < 90) url.searchParams.set("q", "90");
      return url.toString();
    }
  } catch { /* Local or opaque image references retain their original value. */ }
  // Do not modify signed storage URLs or backend image identifiers.
  return uri;
}