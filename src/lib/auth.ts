import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { ACCOUNT_CLEARED_EVENT } from "./account-data";
import { api, ApiError, clearAuthTokens, getAccessToken } from "./api";
import type { User } from "./types";

export function useMe() {
  const client = useQueryClient();
  useEffect(() => {
    // A full navigation also drops module-memory copies of location, wallet and notifications.
    const reset = () => { void client.cancelQueries(); client.clear(); window.location.replace(getAccessToken() ? "/home" : "/login"); };
    window.addEventListener(ACCOUNT_CLEARED_EVENT, reset);
    return () => window.removeEventListener(ACCOUNT_CLEARED_EVENT, reset);
  }, [client]);
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await api<User>("/auth/me");
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          return null;
        }
        throw e;
      }
    },
    staleTime: 30_000,
    retry: false,
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    clearAuthTokens();
    await qc.cancelQueries();
    qc.clear();
    qc.setQueryData(["me"], null);
  };
}
