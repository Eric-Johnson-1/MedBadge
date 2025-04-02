/**
 * Badge rendering API routes — dynamic SVG/PNG/WebP badge generation.
 *
 * GET /api/v1/badge/:tokenId       — Render badge image (dynamic, changes daily)
 * GET /api/v1/badge/:tokenId/json  — Get OpenSea-compatible metadata JSON
 */
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { BadgeParamsSchema, BadgeQuerySchema } from "../validators/schemas";
import { renderBadge, generateMetadataJSON } from "../services/badge-renderer";
import { rateLimitMiddleware } from "../middleware/rate-limit";
import { CACHE_TTL } from "../config/constants";
import { env } from "../config/env";

const badgeRoutes = new Hono();

/**
 * GET /:tokenId — Render a dynamic badge image.
 * Supports SVG, PNG, and WebP output formats.
 * Badge gradient changes daily based on (tokenId + date) hash.
 * Heavily cached — badge images are deterministic for a given day.
 */
badgeRoutes.get(
    "/:tokenId",
    rateLimitMiddleware("badge"),
    zValidator("param", BadgeParamsSchema),
    zValidator("query", BadgeQuerySchema),
    async (c) => {
        const { tokenId } = c.req.valid("param");
        const { lang, format, size } = c.req.valid("query");

        try {
            const result = await renderBadge(tokenId, { lang, format, size });

            return new Response(new Uint8Array(result.buffer), {
                headers: {
                    "Content-Type": result.contentType,
                    "Cache-Control": `public, max-age=${CACHE_TTL.BADGE_IMAGE}, stale-while-revalidate=3600`,
                },
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Badge rendering failed";
            return c.json({ success: false, error: message, timestamp: Date.now() }, 404);
        }
    },
);

/**
 * GET /:tokenId/json — Get OpenSea-compatible metadata JSON.
 * The `image` field points back to the badge rendering endpoint for
 * dynamic updates without on-chain transactions.
 */
badgeRoutes.get(
    "/:tokenId/json",
    rateLimitMiddleware("public"),
    zValidator("param", BadgeParamsSchema),
    async (c) => {
        const { tokenId } = c.req.valid("param");

        const metadata = await generateMetadataJSON(tokenId, env.API_BASE_URL);
        if (!metadata) {
            return c.json({ success: false, error: "Token not found", timestamp: Date.now() }, 404);
        }

        // Cache metadata for a shorter period (records can be revoked)
        c.header("Cache-Control", `public, max-age=${CACHE_TTL.USER_RECORDS}`);

        return c.json(metadata);
    },
);

export default badgeRoutes;
