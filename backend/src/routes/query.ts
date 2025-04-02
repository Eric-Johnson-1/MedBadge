/**
 * User data query API routes — records, levels, and statistics.
 * These endpoints read from The Graph subgraph for efficient indexed queries,
 * with on-chain RPC fallback for direct contract reads.
 *
 * GET /api/v1/user/:address/records — Get all vaccination records for a user
 * GET /api/v1/user/:address/level   — Get user's level and progress
 * GET /api/v1/vaccines              — Get all registered vaccine types
 * GET /api/v1/institutions/:id      — Get institution details
 * GET /api/v1/records/:tokenId      — Get a specific record
 * GET /api/v1/stats                 — Get system statistics
 */
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
    UserAddressParamsSchema,
    UserRecordsQuerySchema,
    InstitutionParamsSchema,
    BadgeParamsSchema,
} from "../validators/schemas";
import {
    getRecord,
    isRecordValid,
    getAllVaccineTypes,
    getInstitution,
    getTotalSupply,
    getInstitutionCount,
} from "../services/chain-reader";
import { queryUserRecords, querySystemStats } from "../services/graph-client";
import { calculateUserLevel } from "../services/level-calculator";
import { rateLimitMiddleware } from "../middleware/rate-limit";
import { CACHE_TTL } from "../config/constants";
import { RecordStatus } from "../types";
import type { Address } from "viem";

const queryRoutes = new Hono();

/**
 * GET /user/:address/records — Get all vaccination records for a wallet address.
 * Queries The Graph subgraph for efficient indexed results.
 * Supports filtering by status and vaccine type, with pagination.
 */
queryRoutes.get(
    "/user/:address/records",
    rateLimitMiddleware("public"),
    zValidator("param", UserAddressParamsSchema),
    zValidator("query", UserRecordsQuerySchema),
    async (c) => {
        const { address } = c.req.valid("param");
        const { status, vaccine, limit, offset } = c.req.valid("query");

        try {
            // Query The Graph for indexed results
            const records = await queryUserRecords(
                address as Address,
                { status, vaccine, limit, offset },
            );

            c.header("Cache-Control", `public, max-age=${CACHE_TTL.USER_RECORDS}`);

            return c.json({
                success: true,
                data: {
                    address,
                    records,
                    total: records.length,
                    limit,
                    offset,
                },
                timestamp: Date.now(),
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to fetch records";
            return c.json({ success: false, error: message, timestamp: Date.now() }, 500);
        }
    },
);

/**
 * GET /user/:address/level — Get user's level and per-vaccine progress.
 * Calculates the weighted level based on all valid vaccination records.
 */
queryRoutes.get(
    "/user/:address/level",
    rateLimitMiddleware("public"),
    zValidator("param", UserAddressParamsSchema),
    async (c) => {
        const { address } = c.req.valid("param");

        try {
            // Fetch user records and vaccine types
            const records = await queryUserRecords(address as Address, {
                status: "all",
                limit: 1000,
                offset: 0,
            });
            const vaccineTypes = await getAllVaccineTypes();

            // Calculate level
            const level = calculateUserLevel(records, vaccineTypes);

            c.header("Cache-Control", `public, max-age=${CACHE_TTL.USER_LEVEL}`);

            return c.json({
                success: true,
                data: { address, ...level },
                timestamp: Date.now(),
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to calculate level";
            return c.json({ success: false, error: message, timestamp: Date.now() }, 500);
        }
    },
);

/**
 * GET /vaccines — Get all registered vaccine types from the on-chain registry.
 */
queryRoutes.get("/vaccines", rateLimitMiddleware("public"), async (c) => {
    try {
        const vaccines = await getAllVaccineTypes();

        c.header("Cache-Control", `public, max-age=${CACHE_TTL.VACCINE_LIST}`);

        return c.json({
            success: true,
            data: { vaccines, total: vaccines.length },
            timestamp: Date.now(),
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch vaccines";
        return c.json({ success: false, error: message, timestamp: Date.now() }, 500);
    }
});

/**
 * GET /institutions/:id — Get institution details.
 */
queryRoutes.get(
    "/institutions/:id",
    rateLimitMiddleware("public"),
    zValidator("param", InstitutionParamsSchema),
    async (c) => {
        const { id } = c.req.valid("param");

        try {
            const institution = await getInstitution(id);
            if (!institution) {
                return c.json({ success: false, error: "Institution not found", timestamp: Date.now() }, 404);
            }

            c.header("Cache-Control", `public, max-age=${CACHE_TTL.INSTITUTION_INFO}`);

            return c.json({
                success: true,
                data: institution,
                timestamp: Date.now(),
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to fetch institution";
            return c.json({ success: false, error: message, timestamp: Date.now() }, 500);
        }
    },
);

/**
 * GET /records/:tokenId — Get a specific vaccination record by token ID.
 * Falls back to direct on-chain RPC call.
 */
queryRoutes.get(
    "/records/:tokenId",
    rateLimitMiddleware("public"),
    zValidator("param", BadgeParamsSchema),
    async (c) => {
        const { tokenId } = c.req.valid("param");

        try {
            const record = await getRecord(BigInt(tokenId));
            if (!record) {
                return c.json({ success: false, error: "Record not found", timestamp: Date.now() }, 404);
            }

            const valid = await isRecordValid(BigInt(tokenId));

            c.header("Cache-Control", `public, max-age=${CACHE_TTL.USER_RECORDS}`);

            return c.json({
                success: true,
                data: {
                    ...record,
                    tokenId: record.tokenId.toString(),
                    isValid: valid,
                },
                timestamp: Date.now(),
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to fetch record";
            return c.json({ success: false, error: message, timestamp: Date.now() }, 500);
        }
    },
);

/**
 * GET /stats — Get system-wide statistics.
 */
queryRoutes.get("/stats", rateLimitMiddleware("public"), async (c) => {
    try {
        // Try The Graph first, fall back to on-chain reads
        let stats;
        try {
            stats = await querySystemStats();
        } catch {
            // Fallback: direct on-chain reads
            const totalSupply = await getTotalSupply();
            const vaccineTypes = await getAllVaccineTypes();
            const institutionCount = await getInstitutionCount();

            stats = {
                totalRecords: Number(totalSupply),
                totalUsers: 0, // Requires indexing to calculate unique owners
                totalInstitutions: institutionCount,
                totalVaccineTypes: vaccineTypes.length,
            };
        }

        c.header("Cache-Control", `public, max-age=${CACHE_TTL.STATS}`);

        return c.json({
            success: true,
            data: stats,
            timestamp: Date.now(),
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch stats";
        return c.json({ success: false, error: message, timestamp: Date.now() }, 500);
    }
});

export default queryRoutes;
