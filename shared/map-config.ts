/** One source for the published Arabic-label styles; no provider credentials. */
export const MAP_TILE_STYLES = { streets: "aho2026/cmxcsuf3k00qr01s85i9577se", dark: "aho2026/cmxcsumm600rk01qq57lqg7q3" } as const;
export const MAP_ATTRIBUTION = "© Mapbox © OpenStreetMap";
export type MapStyle = keyof typeof MAP_TILE_STYLES;
export type MapConfig = { tileTemplate: string; version: string; attribution: string };
export type MapStyleEnv = { MAPBOX_STYLE_STREETS?: string; MAPBOX_STYLE_DARK?: string; MAPBOX_STYLE_VERSION?: string };
export function resolveMapStyle(style: MapStyle, env: MapStyleEnv = {}): string {
  const candidate = style === "dark" ? env.MAPBOX_STYLE_DARK : env.MAPBOX_STYLE_STREETS;
  return candidate && /^[a-zA-Z0-9_-]{1,64}\/[a-zA-Z0-9_-]{1,128}$/.test(candidate) ? candidate : MAP_TILE_STYLES[style];
}
export function mapConfig(style: MapStyle = "streets", env: MapStyleEnv = {}): MapConfig {
  const version = `${resolveMapStyle(style, env)}:${env.MAPBOX_STYLE_VERSION ?? "1"}`;
  return { tileTemplate: `/api/public/maps/tiles/{z}/{x}/{y}@2x?style=${style}&v=${encodeURIComponent(version)}`, version, attribution: MAP_ATTRIBUTION };
}
/** Memory-only public config, shared per client; revalidate on map open/resume. */
export function createMapConfigCache() {
  const cached: Partial<Record<MapStyle, MapConfig>> = {};
  const pending: Partial<Record<MapStyle, Promise<MapConfig>>> = {};
  return {
    get: (style: MapStyle) => cached[style] ?? mapConfig(style),
    refresh(style: MapStyle, load: () => Promise<unknown>): Promise<MapConfig> {
      const running = pending[style];
      if (running) return running;
      const task = (async () => {
        try {
          const data = await load() as Partial<MapConfig> | null;
          // Accept only the owned tile route, never an arbitrary remote URL.
          if (data && typeof data.version === "string" && data.version.length <= 512 &&
              data.tileTemplate === `/api/public/maps/tiles/{z}/{x}/{y}@2x?style=${style}&v=${encodeURIComponent(data.version)}` &&
              data.attribution === MAP_ATTRIBUTION) cached[style] = data as MapConfig;
        } catch { /* retain the last known style for offline maps */ }
        return cached[style] ?? mapConfig(style);
      })();
      pending[style] = task;
      void task.finally(() => { delete pending[style]; });
      return task;
    },
  };
}
