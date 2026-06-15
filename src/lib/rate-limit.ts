import "server-only";

interface Entry {
  timestamps: number[];
}

const store = new Map<string, Entry>();

// Prune stale keys periodically to prevent unbounded memory growth
setInterval(() => {
  const cutoff = Date.now() - 60 * 60 * 1000; // 1 hour
  for (const [key, entry] of store.entries()) {
    if (!entry.timestamps.some((t) => t > cutoff)) store.delete(key);
  }
}, 10 * 60 * 1000); // every 10 min

export function clearRateLimit(key: string): void {
  store.delete(key);
}

export function clearAllRateLimits(): void {
  store.clear();
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterMs: number } {
  const now = Date.now();
  const windowStart = now - windowMs;

  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  if (entry.timestamps.length >= maxRequests) {
    const retryAfterMs = entry.timestamps[0] + windowMs - now;
    store.set(key, entry);
    return { allowed: false, remaining: 0, retryAfterMs };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return { allowed: true, remaining: maxRequests - entry.timestamps.length, retryAfterMs: 0 };
}
