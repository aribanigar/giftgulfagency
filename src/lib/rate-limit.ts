import { headers } from "next/headers";
import { getRedis } from "@/lib/redis";

/** Best-effort client IP from the proxy headers Vercel (and most hosts) set. */
async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

// Per-instance fallback when Redis isn't configured (local dev, or a host
// without the integration). Not shared across instances, but better than none.
const memory = new Map<string, { count: number; resetAt: number }>();

/**
 * Fixed-window limit per client IP. Returns true when the request is allowed.
 * Fails open if Redis errors, so a store outage never blocks real enquiries.
 */
export async function rateLimit(bucket: string, limit: number, windowSec: number) {
  const key = `gifts-gulf:rl:${bucket}:${await clientIp()}`;
  const redis = getRedis();
  if (redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, windowSec);
      return count <= limit;
    } catch (err) {
      console.error("[rate limit unavailable]", err);
      return true;
    }
  }
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}
