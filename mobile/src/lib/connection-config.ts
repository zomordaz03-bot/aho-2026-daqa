import Constants from "expo-constants";
import { PRODUCTION_API_URL } from "./app-content-contract";

const extra = Constants.expoConfig?.extra as { apiUrl?: string; mapsProxyUrl?: string } | undefined;
function trustedUrl(value: string | undefined, fallback: string, hosts: string[]) {
  try {
    const url = new URL(value ?? fallback);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && hosts.includes(url.hostname) ? url.href.replace(/\/$/, "") : fallback;
  } catch { return fallback; }
}
export const OFFICIAL_API_URL = trustedUrl(extra?.apiUrl, PRODUCTION_API_URL, ["www.aho-eg.com", "aho-eg.com"]);
export const PARTNER_REQUEST_URL = `${OFFICIAL_API_URL}/public/partner`;
export const WEB_BRIDGE_URL = trustedUrl(extra?.mapsProxyUrl, "https://aho-server.online", ["aho-server.online", "aho-2026-daqa.lovable.app"]);