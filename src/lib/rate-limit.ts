import { Ratelimit } from "@upstash/ratelimit";
import { kv } from "@vercel/kv";

// In-memory fallback for local development or when KV credentials are not set
const inMemoryCache = new Map<string, { count: number; reset: number }>();

export const rateLimiter = process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
    ? new Ratelimit({
          redis: kv,
          limiter: Ratelimit.slidingWindow(5, "10 s"),
          analytics: true,
          prefix: "campusgo:ratelimit",
      })
    : null;

export async function checkRateLimit(identifier: string): Promise<{ success: boolean; limit: number; remaining: number; reset: number }> {
    if (rateLimiter) {
        try {
            return await rateLimiter.limit(identifier);
        } catch (err) {
            console.warn("KV Rate Limiting error, falling back to in-memory:", err);
        }
    }

    // Graceful in-memory fallback (5 requests per 10 seconds)
    const now = Date.now();
    const windowMs = 10 * 1000;
    const limit = 5;

    const record = inMemoryCache.get(identifier);
    if (!record || now > record.reset) {
        const newReset = now + windowMs;
        inMemoryCache.set(identifier, { count: 1, reset: newReset });
        return { success: true, limit, remaining: limit - 1, reset: newReset };
    }

    if (record.count >= limit) {
        return { success: false, limit, remaining: 0, reset: record.reset };
    }

    record.count += 1;
    return { success: true, limit, remaining: limit - record.count, reset: record.reset };
}
