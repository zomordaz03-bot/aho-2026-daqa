export type AddressSuggestion = { id: string; label: string; lat: number; lng: number };

/** Only actual provider coordinates can move a delivery pin. */
export function addressSuggestions(body: unknown): AddressSuggestion[] {
  if (!body || typeof body !== "object") return [];
  const features = (body as Record<string, unknown>)["features"];
  if (!Array.isArray(features)) return [];
  return features.flatMap((feature: unknown) => {
    if (!feature || typeof feature !== "object") return [];
    const f = feature as Record<string, unknown>;
    const center = f["center"];
    const id = f["id"], label = f["place_name"];
    if (typeof id !== "string" || typeof label !== "string" || !label.trim() || !Array.isArray(center)) return [];
    const [lng, lat] = center;
    if (typeof lng !== "number" || typeof lat !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return [];
    return [{ id, label, lat, lng }];
  }).slice(0, 5);
}

export function addressSearchParams(query: string, point?: { lat: number; lng: number } | null) {
  const params = new URLSearchParams({ q: query.trim() });
  if (point && Number.isFinite(point.lat) && Number.isFinite(point.lng)) params.set("proximity", `${point.lng},${point.lat}`);
  return params.toString();
}