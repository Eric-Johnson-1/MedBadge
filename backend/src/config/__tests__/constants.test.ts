/**
 * Guard tests for system-wide constants.
 *
 * These tests ensure critical constants maintain their expected invariants.
 * If a developer accidentally modifies these values, these tests will catch it.
 */
import { describe, it, expect } from "bun:test";
import {
    LEVEL_THRESHOLDS,
    FULL_IMMUNIZATION_BONUS,
    POINTS_PER_VACCINE,
    CACHE_TTL,
    RATE_LIMITS,
    QR_CODE_VALIDITY_SECONDS,
    MAX_REQUEST_BODY_SIZE,
    SIGNATURE_MESSAGES,
} from "../../config/constants";

// ── Level Thresholds ────────────────────────────────────────────────────────

describe("LEVEL_THRESHOLDS", () => {
    it("should have exactly 5 levels", () => {
        expect(LEVEL_THRESHOLDS.length).toBe(5);
    });

    it("should start from Bronze (level 1) to Diamond (level 5)", () => {
        expect(LEVEL_THRESHOLDS[0]!.name).toBe("Bronze");
        expect(LEVEL_THRESHOLDS[0]!.level).toBe(1);
        expect(LEVEL_THRESHOLDS[4]!.name).toBe("Diamond");
        expect(LEVEL_THRESHOLDS[4]!.level).toBe(5);
    });

    it("should have strictly increasing minPoints", () => {
        for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
            expect(LEVEL_THRESHOLDS[i]!.minPoints).toBeGreaterThan(
                LEVEL_THRESHOLDS[i - 1]!.minPoints,
            );
        }
    });

    it("should have strictly increasing levels", () => {
        for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
            expect(LEVEL_THRESHOLDS[i]!.level).toBe((LEVEL_THRESHOLDS[i - 1]!.level + 1) as typeof LEVEL_THRESHOLDS[number]["level"]);
        }
    });

    it("should have non-negative discount values", () => {
        for (const threshold of LEVEL_THRESHOLDS) {
            expect(threshold.discount).toBeGreaterThanOrEqual(0);
        }
    });

    it("should start with 0 minPoints for Bronze", () => {
        expect(LEVEL_THRESHOLDS[0]!.minPoints).toBe(0);
    });

    it("should have increasing discount values", () => {
        for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
            expect(LEVEL_THRESHOLDS[i]!.discount).toBeGreaterThanOrEqual(
                LEVEL_THRESHOLDS[i - 1]!.discount,
            );
        }
    });
});

// ── Point Constants ─────────────────────────────────────────────────────────

describe("Point constants", () => {
    it("FULL_IMMUNIZATION_BONUS should be a positive number", () => {
        expect(FULL_IMMUNIZATION_BONUS).toBeGreaterThan(0);
    });

    it("POINTS_PER_VACCINE should be a positive number", () => {
        expect(POINTS_PER_VACCINE).toBeGreaterThan(0);
    });
});

// ── Cache TTL ───────────────────────────────────────────────────────────────

describe("CACHE_TTL", () => {
    it("should have all positive TTL values", () => {
        for (const [key, value] of Object.entries(CACHE_TTL)) {
            expect(value).toBeGreaterThan(0);
        }
    });

    it("should have badge cache longer than user records cache", () => {
        expect(CACHE_TTL.BADGE_IMAGE).toBeGreaterThan(CACHE_TTL.USER_RECORDS);
    });
});

// ── Rate Limits ─────────────────────────────────────────────────────────────

describe("RATE_LIMITS", () => {
    it("should have all positive limit values", () => {
        for (const [key, config] of Object.entries(RATE_LIMITS)) {
            expect(config.limit).toBeGreaterThan(0);
        }
    });

    it("should have public limits higher than sensitive limits", () => {
        expect(RATE_LIMITS.PUBLIC.limit).toBeGreaterThan(RATE_LIMITS.SENSITIVE.limit);
    });
});

// ── Other Constants ─────────────────────────────────────────────────────────

describe("Other constants", () => {
    it("QR_CODE_VALIDITY_SECONDS should be a reasonable value (1-10 minutes)", () => {
        expect(QR_CODE_VALIDITY_SECONDS).toBeGreaterThanOrEqual(60);
        expect(QR_CODE_VALIDITY_SECONDS).toBeLessThanOrEqual(600);
    });

    it("MAX_REQUEST_BODY_SIZE should be at least 1KB", () => {
        expect(MAX_REQUEST_BODY_SIZE).toBeGreaterThanOrEqual(1024);
    });

    it("SIGNATURE_MESSAGES should have non-empty values", () => {
        expect(SIGNATURE_MESSAGES.API_REQUEST.length).toBeGreaterThan(0);
        expect(SIGNATURE_MESSAGES.ENCRYPTION_KEY.length).toBeGreaterThan(0);
    });
});
