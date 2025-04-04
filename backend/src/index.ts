/**
 * MedBadge Backend API — Main entry point.
 *
 * Stack: Hono + Bun — edge-ready, zero-dependency runtime.
 * Mounts all route modules and applies global middleware.
 */
import { Hono } from "hono";
import { logger } from "hono/logger";
import { prettyJSON } from "hono/pretty-json";
import { secureHeaders } from "hono/secure-headers";
import { timing } from "hono/timing";

import { corsMiddleware } from "./middleware/cors";
import { errorHandler } from "./middleware/error-handler";
import { env } from "./config/env";

// Route modules
import metadataRoutes from "./routes/metadata";
import badgeRoutes from "./routes/badge";
import queryRoutes from "./routes/query";
import healthRoutes from "./routes/health";

import { version } from "./config/version";

// ─── Create app ──────────────────────────────────────────────────────────
const app = new Hono();

// ─── Global Middleware ───────────────────────────────────────────────────
app.use("*", timing());                // Server-Timing header
app.use("*", logger());                // Request logging
app.use("*", corsMiddleware());        // CORS
app.use("*", secureHeaders());         // Security headers (XSS, etc.)

// Pretty-print JSON only in development (adds overhead in production)
if (env.NODE_ENV !== "production") {
    app.use("*", prettyJSON());
}

// ─── Global Error Handler ────────────────────────────────────────────────
app.onError(errorHandler);

// ─── Mount Routes ────────────────────────────────────────────────────────
app.route("/api/v1/metadata", metadataRoutes);
app.route("/api/v1/badge", badgeRoutes);
app.route("/api/v1", queryRoutes);
app.route("/health", healthRoutes);

// ─── Root endpoint ───────────────────────────────────────────────────────
app.get("/", (c) =>
    c.json({
        name: "MedBadge API",
        version,
        docs: "/health",
        endpoints: {
            metadata: "/api/v1/metadata",
            badge: "/api/v1/badge/:tokenId",
            user: "/api/v1/user/:address",
            vaccines: "/api/v1/vaccines",
            institutions: "/api/v1/institutions/:id",
            records: "/api/v1/records/:tokenId",
            stats: "/api/v1/stats",
            health: "/health",
        },
    }),
);
