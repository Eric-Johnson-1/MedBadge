/**
 * Health check and system monitoring routes.
 *
 * GET /health      — Simple alive check
 * GET /health/full — Detailed dependency status
 */
import { Hono } from "hono";
import { env } from "../config/env";
import { publicClient } from "../config/chain";
import { redis } from "../middleware/rate-limit";
import { version } from "../config/version";
import type { HealthStatus } from "../types";

const healthRoutes = new Hono();

/** Application start time for uptime calculation */
const startTime = Date.now();

/**
 * GET / — Simple alive check (for load balancers / k8s probes).
 */
healthRoutes.get("/", (c) => {
    return c.json({
        status: "ok",
        timestamp: Date.now(),
        version,
    });
});

/**
 * GET /full — Detailed health check with dependency status.
 * Checks RPC, Redis, IPFS, and The Graph connectivity.
 */
healthRoutes.get("/full", async (c) => {
    const checks: HealthStatus["dependencies"] = {
        rpc: "error",
        ipfs: "error",
        redis: "error",
        graph: "error",
    };

    // Check RPC connectivity
    try {
        await publicClient.getChainId();
        checks.rpc = "ok";
    } catch { /* RPC down */ }

    // Check Redis connectivity
    try {
        if (redis) {
            await redis.ping();
            checks.redis = "ok";
        } else {
            checks.redis = "ok"; // Redis not configured = not a dependency in dev
        }
    } catch { /* Redis down */ }

    // Check IPFS (Pinata) connectivity
    try {
        if (env.PINATA_JWT) {
            const res = await fetch("https://api.pinata.cloud/data/testAuthentication", {
                headers: { Authorization: `Bearer ${env.PINATA_JWT}` },
            });
            if (res.ok) checks.ipfs = "ok";
        } else {
            checks.ipfs = "ok"; // Not configured = not a dependency in dev
        }
    } catch { /* IPFS down */ }

    // Check The Graph connectivity
    try {
        const res = await fetch(env.THE_GRAPH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: "{ _meta { block { number } } }" }),
        });
        if (res.ok) checks.graph = "ok";
    } catch { /* The Graph down */ }

    // Determine overall status
    const allOk = Object.values(checks).every((v) => v === "ok");
    const overallStatus = allOk ? "healthy" : "degraded";

    const healthStatus: HealthStatus = {
        status: overallStatus,
        dependencies: checks,
        version,
        uptime: Math.floor((Date.now() - startTime) / 1000),
    };

    const statusCode = overallStatus === "healthy" ? 200 : 503;
    return c.json(healthStatus, statusCode);
});

export default healthRoutes;
