import { Redis } from "@upstash/redis";

// The Vercel Marketplace Redis (Upstash) integration injects either naming
// convention depending on when it was connected. Support both.
function redisEnv() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

export function isRedisConfigured() {
  return redisEnv() !== null;
}

let client: Redis | null | undefined;

export function getRedis(): Redis | null {
  if (client === undefined) {
    const env = redisEnv();
    client = env ? new Redis(env) : null;
  }
  return client;
}
