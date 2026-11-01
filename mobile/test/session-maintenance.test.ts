import { expect, test } from "bun:test";
import { startSessionMaintenance } from "../src/lib/session-maintenance";

test("saved login renews on launch, resume and reconnect but not in background", async () => {
  let calls = 0;
  let active = true;
  let activity: (active: boolean) => void = () => {};
  let reconnect: () => void = () => {};
  const stop = startSessionMaintenance({
    renew: async () => { calls++; },
    isActive: () => active,
    onActivity: (listener) => { activity = listener; return () => {}; },
    onReconnect: (listener) => { reconnect = listener; return () => {}; },
  });
  try {
    await Promise.resolve();
    expect(calls).toBe(1);
    active = false;
    activity(false);
    reconnect();
    await Promise.resolve();
    expect(calls).toBe(1);
    active = true;
    activity(true);
    await Promise.resolve();
    expect(calls).toBe(2);
    reconnect();
    await Promise.resolve();
    expect(calls).toBe(3);
  } finally { stop(); }
  reconnect();
  expect(calls).toBe(3);
});