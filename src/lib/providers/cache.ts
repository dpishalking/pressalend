import { prisma } from "@/lib/db/prisma";

const DEFAULT_TTL_MS = 30 * 24 * 60 * 60 * 1_000;
const memory = new Map<string, { expiresAt: number; payload: unknown }>();

function memoryKey(provider: string, cacheKey: string): string {
  return `${provider}:${cacheKey}`;
}

export async function getCached<T>(provider: string, cacheKey: string): Promise<T | null> {
  const key = memoryKey(provider, cacheKey);
  const local = memory.get(key);
  if (local && local.expiresAt > Date.now()) return local.payload as T;

  try {
    const entry = await prisma.apiCache.findUnique({
      where: { provider_cacheKey: { provider, cacheKey } },
    });
    if (!entry || entry.expiresAt <= new Date()) return null;
    memory.set(key, { expiresAt: entry.expiresAt.getTime(), payload: entry.payload });
    return entry.payload as T;
  } catch {
    return local && local.expiresAt > Date.now() ? (local.payload as T) : null;
  }
}

export async function setCached<T>(
  provider: string,
  cacheKey: string,
  payload: T,
  ttlDays = 30,
): Promise<void> {
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1_000);
  memory.set(memoryKey(provider, cacheKey), { expiresAt: expiresAt.getTime(), payload });
  try {
    await prisma.apiCache.upsert({
      where: { provider_cacheKey: { provider, cacheKey } },
      create: { provider, cacheKey, payload: payload as object, expiresAt },
      update: { payload: payload as object, expiresAt },
    });
  } catch {
    // Memory cache still works if DB write fails.
  }
}

export async function getCachedStaleWhileRevalidate<T>(
  provider: string,
  cacheKey: string,
  loader: () => Promise<T>,
  ttlDays = 30,
): Promise<T> {
  const cached = await getCached<T>(provider, cacheKey);
  if (cached) {
    void loader()
      .then((value) => setCached(provider, cacheKey, value, ttlDays))
      .catch(() => undefined);
    return cached;
  }
  const value = await loader();
  await setCached(provider, cacheKey, value, ttlDays);
  return value;
}

export { DEFAULT_TTL_MS };
