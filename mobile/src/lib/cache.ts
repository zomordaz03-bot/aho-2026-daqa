import { getJSON, setJSON, storage, accountGeneration } from "./storage";
import { createLogger } from "./logger";

/**
 * Read-through offline cache for repository reads.
 *
 * Every successful GET is mirrored into MMKV. When the network call fails
 * (offline, timeout, 5xx) we serve the last good snapshot instead of throwing,
 * so browsing keeps working on a bad connection.
 */

const PREFIX = "cache.v1.";
const logger = createLogger("cache");

type Entry<T> = { value: T; savedAt: number };

export function readCache<T>(key: string, maxAgeMs = 24 * 60 * 60_000): Entry<T> | null {
  const entry = getJSON<Entry<T>>(`${PREFIX}${key}`);
  if (!entry) return null;
  if (Date.now() - entry.savedAt > maxAgeMs) return null;
  return entry;
}

export function writeCache<T>(key: string, value: T) {
  setJSON(`${PREFIX}${key}`, { value, savedAt: Date.now() } satisfies Entry<T>);
}

/** Runs `fetcher`, caches the result, and falls back to the snapshot on failure. */
export async function cached<T>(
  key: string,
  fetcher: () => Promise<T>,
  maxAgeMs?: number,
): Promise<T> {
  const generation = accountGeneration();
  try {
    const value = await fetcher();
    if (generation !== accountGeneration()) throw new Error("Account changed");
    writeCache(key, value);
    return value;
  } catch (error) {
    if (generation !== accountGeneration()) throw error;
    const status = (error as { status?: number }).status;
    if (status === 401 || status === 403) throw error;
    const snapshot = readCache<T>(key, maxAgeMs);
    if (snapshot) {
      logger.warn(`serving cached "${key}" after a failed request`, {
        message: (error as Error)?.message,
      });
      return snapshot.value;
    }
    throw error;
  }
}

/** Drops cache entries older than `maxAgeMs` (called once at startup). */
export function pruneCache(maxAgeMs = 7 * 24 * 60 * 60_000) {
  const now = Date.now();
  for (const key of storage.getAllKeys()) {
    if (!key.startsWith(PREFIX)) continue;
    const entry = getJSON<Entry<unknown>>(key);
    if (!entry || now - entry.savedAt > maxAgeMs) storage.delete(key);
  }
}

export function clearCache() {
  for (const key of storage.getAllKeys()) if (key.startsWith(PREFIX)) storage.delete(key);
}
