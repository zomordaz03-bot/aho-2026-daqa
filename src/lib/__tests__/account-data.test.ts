import { afterEach, expect, it, vi } from "vitest";
import { clearBrowserAccountData } from "../account-data";
afterEach(() => vi.unstubAllGlobals());
it("web logout clears private snapshots, never language/theme preferences", () => {
  const stored = new Map([["aho.cart.v1", "private-cart"], ["aho.favorites.v1", "private-favorites"], ["aho_selected_address", "private-address"], ["aho_geo", "private-location"], ["aho.prefs.v1", "en-dark"]]);
  const removePending = vi.fn();
  vi.stubGlobal("window", { localStorage: { removeItem: (key: string) => stored.delete(key) }, sessionStorage: { removeItem: removePending }, dispatchEvent: vi.fn() });
  clearBrowserAccountData();
  expect([...stored.entries()]).toEqual([["aho.prefs.v1", "en-dark"]]);
  expect(removePending).toHaveBeenCalledWith("aho_pending_auth");
});