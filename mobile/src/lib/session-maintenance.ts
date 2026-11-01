/** Foreground-only renewal keeps the session alive without background polling. */
export const SESSION_RENEW_INTERVAL_MS = 10 * 60_000;

export function startSessionMaintenance(options: {
  renew: () => Promise<unknown>;
  isActive: () => boolean;
  onActivity: (listener: (active: boolean) => void) => () => void;
  onReconnect: (listener: () => void) => () => void;
}) {
  let running = false;
  let stopped = false;
  const renew = async () => {
    if (stopped || running || !options.isActive()) return;
    running = true;
    try { await options.renew(); } catch { /* Temporary failure retains login. */ }
    finally { running = false; }
  };
  void renew();
  const removeActivity = options.onActivity((active) => { if (active) void renew(); });
  const removeReconnect = options.onReconnect(() => { void renew(); });
  const timer = setInterval(() => { void renew(); }, SESSION_RENEW_INTERVAL_MS);
  return () => {
    stopped = true;
    clearInterval(timer);
    removeActivity();
    removeReconnect();
  };
}