type WindowEntry = { timestamps: number[] };

const buckets = new Map<string, WindowEntry>();

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

export function rateLimit(
  key: string,
  options: { limit?: number; windowMs?: number } = {},
): RateLimitResult {
  const limit = options.limit ?? 5;
  const windowMs = options.windowMs ?? 60_000;
  const now = Date.now();
  const entry = buckets.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((timestamp) => timestamp > now - windowMs);
  const resetAt = (entry.timestamps[0] ?? now) + windowMs;
  if (entry.timestamps.length >= limit) {
    buckets.set(key, entry);
    return { allowed: false, remaining: 0, resetAt };
  }
  entry.timestamps.push(now);
  buckets.set(key, entry);
  return { allowed: true, remaining: limit - entry.timestamps.length, resetAt };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}
