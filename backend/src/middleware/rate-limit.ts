/**
 * Rate limiting middleware using Upstash Redis.
 * Different rate limits for public, authenticated, and sensitive endpoints.
 */
import type { Context, Next } from "hono";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env } from "../config/env";
import { RATE_LIMITS } from "../config/constants";

/** Initialize Redis client (lazy — only connects when tokens are available) */
function createRedisClient(): Redis | null {
    if (!env.UPSTASH_REDIS_REST_TOKEN) {
        if (env.NODE_ENV === "production") {
            throw new Error(
                "[RateLimit] Redis is required in production. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
            );
        }
        console.warn("[RateLimit] No Redis token configured — rate limiting disabled (dev mode)");
        return null;
    }
    return new Redis({
        url: env.UPSTASH_REDIS_REST_URL,
        token: env.UPSTASH_REDIS_REST_TOKEN,
    });
}

const redis = createRedisClient();

/** Rate limiter instances for different endpoint tiers */
const limiters = redis
    ? {
        public: new Ratelimit({
            redis,
            limiter: Ratelimit.slidingWindow(RATE_LIMITS.PUBLIC.limit, RATE_LIMITS.PUBLIC.window),
            prefix: "rl:public",
        }),
        authenticated: new Ratelimit({
            redis,
            limiter: Ratelimit.slidingWindow(RATE_LIMITS.AUTHENTICATED.limit, RATE_LIMITS.AUTHENTICATED.window),
            prefix: "rl:auth",
        }),
        sensitive: new Ratelimit({
            redis,
            limiter: Ratelimit.slidingWindow(RATE_LIMITS.SENSITIVE.limit, RATE_LIMITS.SENSITIVE.window),
            prefix: "rl:sensitive",
        }),
        badge: new Ratelimit({
            redis,
            limiter: Ratelimit.slidingWindow(RATE_LIMITS.BADGE.limit, RATE_LIMITS.BADGE.window),
            prefix: "rl:badge",
        }),
    }
    : null;

/**
 * Rate limiting middleware factory.
 * @param tier - The rate limit tier (public, authenticated, sensitive, badge)
 */
export function rateLimitMiddleware(tier: "public" | "authenticated" | "sensitive" | "badge" = "public") {
    return async (c: Context, next: Next) => {
        // Skip rate limiting if Redis is not configured (dev mode)
        if (!limiters) {
            await next();
            return;
        }

        const limiter = limiters[tier];

        // Use IP address or verified wallet address as the rate limit key
        const identifier =
            c.get("verifiedAddress") ||
            c.req.header("x-forwarded-for") ||
            c.req.header("cf-connecting-ip") ||
            "anonymous";

        const result = await limiter.limit(identifier);

        // Set rate limit headers
        c.header("X-RateLimit-Limit", result.limit.toString());
        c.header("X-RateLimit-Remaining", result.remaining.toString());
        c.header("X-RateLimit-Reset", result.reset.toString());

        if (!result.success) {
            return c.json(
                {
                    success: false,
                    error: "Rate limit exceeded. Please try again later.",
                },
                429,
            );
        }

        await next();
    };
}

/** Export Redis client for use in caching services */
export { redis };
