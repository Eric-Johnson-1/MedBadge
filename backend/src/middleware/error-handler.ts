/**
 * Global error handler middleware.
 * Catches all unhandled errors and returns a consistent JSON error response.
 * Sanitizes error details in production to prevent information leakage.
 */
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import { env } from "../config/env";

/**
 * Structured error response handler for Hono's onError hook.
 */
export function errorHandler(err: Error, c: Context) {
    console.error(`[Error] ${err.message}`, env.NODE_ENV === "development" ? err.stack : "");

    // Hono HTTP exceptions (thrown by middleware, etc.)
    if (err instanceof HTTPException) {
        return c.json(
            {
                success: false,
                error: err.message,
                timestamp: Date.now(),
            },
            err.status,
        );
    }

    // Zod validation errors — return helpful details
    if (err instanceof ZodError) {
        const issues = err.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
        }));

        return c.json(
            {
                success: false,
                error: "Validation failed",
                details: issues,
                timestamp: Date.now(),
            },
            400,
        );
    }

    // Generic unhandled errors — sanitize in production
    const message =
        env.NODE_ENV === "production" ? "Internal server error" : err.message || "Unknown error";

    return c.json(
        {
            success: false,
            error: message,
            timestamp: Date.now(),
        },
        500,
    );
}
