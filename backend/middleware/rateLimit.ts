import { NextFunction, Request, Response } from "express";
import { ensureRedisConnection } from "../config/redis";

type RateLimiterOptions = {
  prefix: string;
  windowMs: number;
  max: number;
};

const memoryFallback = new Map<string, { count: number; resetAt: number }>();

export function createRateLimiter(options: RateLimiterOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = `${options.prefix}:${req.ip}:${req.path}`;
    const now = Date.now();

    try {
      const redis = await ensureRedisConnection();
      const count = await redis.incr(key);

      if (count === 1) {
        await redis.pexpire(key, options.windowMs);
      }

      const ttlMs = await redis.pttl(key);
      res.setHeader("X-RateLimit-Limit", options.max);
      res.setHeader("X-RateLimit-Remaining", Math.max(options.max - count, 0));
      res.setHeader("X-RateLimit-Reset", new Date(now + ttlMs).toISOString());

      if (count > options.max) {
        return res.status(429).json({
          message: "Too many requests. Please slow down and try again shortly."
        });
      }

      return next();
    } catch {
      const existing = memoryFallback.get(key);

      if (!existing || existing.resetAt < now) {
        memoryFallback.set(key, {
          count: 1,
          resetAt: now + options.windowMs
        });
        return next();
      }

      existing.count += 1;
      res.setHeader("X-RateLimit-Limit", options.max);
      res.setHeader("X-RateLimit-Remaining", Math.max(options.max - existing.count, 0));
      res.setHeader("X-RateLimit-Reset", new Date(existing.resetAt).toISOString());

      if (existing.count > options.max) {
        return res.status(429).json({
          message: "Too many requests. Please slow down and try again shortly."
        });
      }

      return next();
    }
  };
}

export const authRateLimit = createRateLimiter({
  prefix: "auth",
  windowMs: 15 * 60 * 1000,
  max: 50
});

export const publicRateLimit = createRateLimiter({
  prefix: "public",
  windowMs: 15 * 60 * 1000,
  max: 120
});

export const apiRateLimit = createRateLimiter({
  prefix: "api",
  windowMs: 60 * 1000,
  max: 240
});
