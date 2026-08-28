import { auth } from "./api";
import { authRepo, devicesRepo, shiftRepo } from "./repository";
import { registerForPush, getCachedPushToken } from "./notifications";
import { createLogger } from "./logger";
import type { RiderProfile } from "./types";

/**
 * Session glue for the rider app.
 *
 * Login must do three things in order:
 *   1. persist the tokens (everything else needs the bearer),
 *   2. register the push token on POST /rider/devices so dispatch offers and
 *      payout notifications reach this handset immediately,
 *   3. load the profile so the UI can render the shift toggle.
 *
 * Device registration is best-effort: a failed push registration must never
 * block a courier from working.
 */

const logger = createLogger("session");

export type LoginResult = { profile: RiderProfile | null; pushToken: string | null };

export async function requestOtp(phone: string) {
  return authRepo.requestOtp(phone);
}

/** Verify OTP → store tokens → register device → fetch profile. */
export async function verifyOtp(phone: string, code: string): Promise<LoginResult> {
  const res = await authRepo.verifyOtp(phone, code);
  auth.set({ accessToken: res.accessToken, refreshToken: res.refreshToken });

  const pushToken = await syncDevice();
  let profile: RiderProfile | null = res.user ?? null;
  try {
    profile = await authRepo.me();
  } catch (error) {
    logger.warn("profile load failed after login", error);
  }
  return { profile, pushToken };
}

/**
 * Registers (or re-registers) the Expo push token for the signed-in courier.
 * Safe to call on every cold start — the backend upserts by token.
 */
export async function syncDevice(projectId?: string): Promise<string | null> {
  if (!auth.isAuthenticated) return null;
  try {
    return await registerForPush(projectId);
  } catch (error) {
    logger.warn("device registration failed", error);
    return null;
  }
}

/** Go offline, drop the device row, clear tokens. */
export async function logout() {
  const token = getCachedPushToken();
  if (token) {
    try {
      await devicesRepo.unregister(token);
    } catch {
      /* server-side cleanup happens on token expiry anyway */
    }
  }
  try {
    await shiftRepo.setOnline(false);
  } catch {
    /* already offline or network down */
  }
  try {
    await authRepo.logout();
  } catch {
    /* stateless refresh tokens — clearing locally is enough */
  }
  auth.clear();
}
