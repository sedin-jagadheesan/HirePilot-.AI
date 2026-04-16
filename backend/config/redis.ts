import Redis from "ioredis";
import { env } from "./environment";
import { logger } from "../utils/logger";

declare global {
  var __redisClient__: Redis | undefined;
}

export const redis =
  global.__redisClient__ ??
  new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    lazyConnect: true
  });

if (process.env.NODE_ENV !== "production") {
  global.__redisClient__ = redis;
}

redis.on("connect", () => logger.info("Connected to Redis"));
redis.on("error", (error) => {
  if (redis.status !== "reconnecting") {
     logger.error(`Redis error: ${error.message}`);
  }
});

export async function ensureRedisConnection() {
  if (redis.status !== "ready" && redis.status !== "connecting") {
    try {
      await redis.connect();
    } catch {
       // Silently fail connection to allow memory fallback in middleware
    }
  }
  return redis;
}

