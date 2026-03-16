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

// ─── 404 fallback ────────────────────────────────────────────────────────
app.notFound((c) =>
    c.json(
        {
            success: false,
            error: "Not found",
            timestamp: Date.now(),
        },
        404,
    ),
);

// ─── Start server ────────────────────────────────────────────────────────
const BOX_WIDTH = 46; // inner character width of the banner box
const titleLine = `🛡️  MedBadge API v${version}`;
console.log(`
╔${"═".repeat(BOX_WIDTH)}╗
║${titleLine.padStart(Math.floor((BOX_WIDTH + titleLine.length) / 2)).padEnd(BOX_WIDTH)}║
║${" ".repeat(BOX_WIDTH)}║
║  Port:    ${String(env.PORT).padEnd(BOX_WIDTH - 12)}║
║  Mode:    ${env.NODE_ENV.padEnd(BOX_WIDTH - 12)}║
║  Chain:   ${String(env.CHAIN_ID).padEnd(BOX_WIDTH - 12)}║
╚${"═".repeat(BOX_WIDTH)}╝
`);

// ─── Graceful Shutdown ──────────────────────────────────────────────────
let isShuttingDown = false;

function handleShutdown(signal: string) {
    if (isShuttingDown) return; // Prevent double-shutdown
    isShuttingDown = true;

    console.log(`\n[${signal}] Shutting down gracefully...`);

    // Force exit after 10s if in-flight requests haven't completed
    const forceExitTimer = setTimeout(() => {
        console.log("[Shutdown] Force exit after timeout");
        process.exit(1);
    }, 10_000);

    // Unref the timer so it doesn't prevent the process from exiting naturally
    if (forceExitTimer.unref) forceExitTimer.unref();

    // Allow Bun to finish in-flight requests, then exit cleanly
    console.log("[Shutdown] Waiting for in-flight requests to complete...");
    process.exit(0);
}

process.on("SIGTERM", () => handleShutdown("SIGTERM"));
process.on("SIGINT", () => handleShutdown("SIGINT"));

export default {
    port: env.PORT,
    fetch: app.fetch,
};

/** Export version for health checks */
export { version };

