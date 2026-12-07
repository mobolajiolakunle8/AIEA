interface RateEntry {
  timestamps: number[];
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __aieaRateLimitStore?: Map<string, RateEntry>;
};

const store =
  globalForRateLimit.__aieaRateLimitStore ??
  new Map<string, RateEntry>();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.__aieaRateLimitStore = store;
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    return xff.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

export function checkRateLimit(
  bucket: string,
  identifier: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const key = `${bucket}:${identifier}`;
  const entry = store.get(key) || { timestamps: [] };
  const validTimestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (validTimestamps.length >= maxRequests) {
    const oldest = validTimestamps[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    store.set(key, { timestamps: validTimestamps });
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  validTimestamps.push(now);
  store.set(key, { timestamps: validTimestamps });

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - validTimestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitStoreForTests() {
  store.clear();
}

export function isBotHoneypotTriggered(body: Record<string, unknown>): boolean {
  const trap = body.websiteUrl ?? body.website_url ?? body._hp;
  return typeof trap === "string" && trap.trim().length > 0;
}
