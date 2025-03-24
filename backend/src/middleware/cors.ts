/**
 * CORS middleware configuration.
 * Restricts API access to approved origins only.
 */
import { cors } from "hono/cors";
import { env } from "../config/env";

/**
 * Create configured CORS middleware.
 * Allowed origins are read from CORS_ORIGINS env var (comma-separated).
 */
export function corsMiddleware() {
    const allowedOrigins = env.CORS_ORIGINS.split(",").map((o) => o.trim());

    return cors({
        origin: (origin) => {
            // No origin (server-to-server, Postman, etc.) — return first allowed origin
            // Returning "*" with credentials:true is forbidden by browsers
            if (!origin) return allowedOrigins[0] ?? "";
            // Check against allowed origins
            if (allowedOrigins.includes(origin)) return origin;
            // Reject unknown origins
            return "";
        },
        allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
        allowHeaders: [
            "Content-Type",
            "Authorization",
            "x-address",
            "x-timestamp",
            "x-signature",
        ],
        exposeHeaders: [
            "X-RateLimit-Limit",
            "X-RateLimit-Remaining",
            "X-RateLimit-Reset",
        ],
        maxAge: 600, // 10 minutes preflight cache
        credentials: true,
    });
}
