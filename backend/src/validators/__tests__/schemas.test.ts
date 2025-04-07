/**
 * Unit tests for Zod validation schemas.
 *
 * Validates that all request schemas correctly accept valid input
 * and reject malformed input with appropriate error messages.
 */
import { describe, it, expect } from "bun:test";
import {
    EncryptMetadataSchema,
    UploadMetadataSchema,
    DeleteMetadataParamsSchema,
    BadgeParamsSchema,
    BadgeQuerySchema,
    UserAddressParamsSchema,
    UserRecordsQuerySchema,
    InstitutionParamsSchema,
    AuthHeadersSchema,
} from "../../validators/schemas";

// ── Ethereum Address Validation ─────────────────────────────────────────────

describe("ethereumAddress validation", () => {
    it("should accept valid checksummed address", () => {
        const result = UserAddressParamsSchema.safeParse({
            address: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18",
        });
        expect(result.success).toBe(true);
    });

    it("should accept valid lowercase address", () => {
        const result = UserAddressParamsSchema.safeParse({
            address: "0x742d35cc6634c0532925a3b844bc9e7595f2bd18",
        });
        expect(result.success).toBe(true);
    });

    it("should reject address without 0x prefix", () => {
        const result = UserAddressParamsSchema.safeParse({
            address: "742d35Cc6634C0532925a3b844Bc9e7595f2bD18",
        });
        expect(result.success).toBe(false);
    });

    it("should reject address with wrong length", () => {
        const result = UserAddressParamsSchema.safeParse({
            address: "0x742d35Cc",
        });
        expect(result.success).toBe(false);
    });

    it("should reject non-hex characters", () => {
        const result = UserAddressParamsSchema.safeParse({
            address: "0xZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ",
        });
        expect(result.success).toBe(false);
    });
});

// ── BadgeParamsSchema ───────────────────────────────────────────────────────

describe("BadgeParamsSchema", () => {
    it("should accept valid token ID", () => {
        const result = BadgeParamsSchema.safeParse({ tokenId: "42" });
        expect(result.success).toBe(true);
        expect(result.data!.tokenId).toBe(42);
    });

    it("should accept token ID 0", () => {
        const result = BadgeParamsSchema.safeParse({ tokenId: "0" });
        expect(result.success).toBe(true);
        expect(result.data!.tokenId).toBe(0);
    });

    it("should reject negative token ID", () => {
        const result = BadgeParamsSchema.safeParse({ tokenId: "-1" });
        expect(result.success).toBe(false);
    });

    it("should reject non-numeric token ID", () => {
        const result = BadgeParamsSchema.safeParse({ tokenId: "abc" });
        expect(result.success).toBe(false);
    });
});

// ── BadgeQuerySchema ────────────────────────────────────────────────────────

describe("BadgeQuerySchema", () => {
    it("should use defaults when no query params provided", () => {
        const result = BadgeQuerySchema.safeParse({});
        expect(result.success).toBe(true);
        expect(result.data!.lang).toBe("en");
        expect(result.data!.format).toBe("svg");
        expect(result.data!.size).toBe(512);
    });

    it("should accept valid format values", () => {
        for (const format of ["svg", "png", "webp"]) {
            const result = BadgeQuerySchema.safeParse({ format });
            expect(result.success).toBe(true);
        }
    });

    it("should reject invalid format", () => {
        const result = BadgeQuerySchema.safeParse({ format: "gif" });
        expect(result.success).toBe(false);
    });

    it("should accept valid sizes", () => {
        for (const size of [256, 512, 1024]) {
            const result = BadgeQuerySchema.safeParse({ size: String(size) });
            expect(result.success).toBe(true);
        }
    });

    it("should reject invalid size", () => {
        const result = BadgeQuerySchema.safeParse({ size: "128" });
        expect(result.success).toBe(false);
    });
});

// ── UserRecordsQuerySchema ──────────────────────────────────────────────────

describe("UserRecordsQuerySchema", () => {
    it("should use defaults when no query params provided", () => {
        const result = UserRecordsQuerySchema.safeParse({});
        expect(result.success).toBe(true);
        expect(result.data!.status).toBe("all");
        expect(result.data!.limit).toBe(50);
        expect(result.data!.offset).toBe(0);
    });

    it("should accept valid status values", () => {
        for (const status of ["active", "revoked", "all"]) {
            const result = UserRecordsQuerySchema.safeParse({ status });
            expect(result.success).toBe(true);
        }
    });

    it("should reject invalid status", () => {
        const result = UserRecordsQuerySchema.safeParse({ status: "pending" });
        expect(result.success).toBe(false);
    });

    it("should enforce limit range (1-100)", () => {
        const tooLow = UserRecordsQuerySchema.safeParse({ limit: "0" });
        expect(tooLow.success).toBe(false);

        const tooHigh = UserRecordsQuerySchema.safeParse({ limit: "101" });
        expect(tooHigh.success).toBe(false);

        const justRight = UserRecordsQuerySchema.safeParse({ limit: "100" });
        expect(justRight.success).toBe(true);
    });

    it("should reject negative offset", () => {
        const result = UserRecordsQuerySchema.safeParse({ offset: "-1" });
        expect(result.success).toBe(false);
    });
});

// ── EncryptMetadataSchema ───────────────────────────────────────────────────

describe("EncryptMetadataSchema", () => {
    const validInput = {
        data: '{"name":"John"}',
        signature: "0xabcdef1234",
        address: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18",
        timestamp: 1700000000,
    };

    it("should accept valid input", () => {
        const result = EncryptMetadataSchema.safeParse(validInput);
        expect(result.success).toBe(true);
    });

    it("should reject empty data string", () => {
        const result = EncryptMetadataSchema.safeParse({ ...validInput, data: "" });
        expect(result.success).toBe(false);
    });

    it("should reject data exceeding 10,000 characters", () => {
        const result = EncryptMetadataSchema.safeParse({
            ...validInput,
            data: "x".repeat(10_001),
        });
        expect(result.success).toBe(false);
    });

    it("should accept data at exactly 10,000 characters", () => {
        const result = EncryptMetadataSchema.safeParse({
            ...validInput,
            data: "x".repeat(10_000),
        });
        expect(result.success).toBe(true);
    });

    it("should reject invalid signature format", () => {
        const result = EncryptMetadataSchema.safeParse({
            ...validInput,
            signature: "not-hex",
        });
        expect(result.success).toBe(false);
    });
});

// ── InstitutionParamsSchema ─────────────────────────────────────────────────

describe("InstitutionParamsSchema", () => {
    it("should accept valid institution ID", () => {
        const result = InstitutionParamsSchema.safeParse({ id: "1" });
        expect(result.success).toBe(true);
        expect(result.data!.id).toBe(1);
    });

    it("should reject ID = 0", () => {
        const result = InstitutionParamsSchema.safeParse({ id: "0" });
        expect(result.success).toBe(false);
    });

    it("should reject negative ID", () => {
        const result = InstitutionParamsSchema.safeParse({ id: "-1" });
        expect(result.success).toBe(false);
    });
});

// ── DeleteMetadataParamsSchema ──────────────────────────────────────────────

describe("DeleteMetadataParamsSchema", () => {
    it("should accept valid CID", () => {
        const result = DeleteMetadataParamsSchema.safeParse({
            cid: "QmXnnyufdzAWL5CqZ2RnSNgPbvCc1ALT73s6epPrRnZ1Xy",
        });
        expect(result.success).toBe(true);
    });

    it("should reject empty CID", () => {
        const result = DeleteMetadataParamsSchema.safeParse({ cid: "" });
        expect(result.success).toBe(false);
    });
});

// ── AuthHeadersSchema ───────────────────────────────────────────────────────

describe("AuthHeadersSchema", () => {
    it("should accept valid auth headers", () => {
        const result = AuthHeadersSchema.safeParse({
            "x-address": "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18",
            "x-timestamp": 1700000000,
            "x-signature": "0xabcdef1234",
        });
        expect(result.success).toBe(true);
    });

    it("should reject missing address", () => {
        const result = AuthHeadersSchema.safeParse({
            "x-timestamp": 1700000000,
            "x-signature": "0xabcdef1234",
        });
        expect(result.success).toBe(false);
    });

    it("should reject missing timestamp", () => {
        const result = AuthHeadersSchema.safeParse({
            "x-address": "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18",
            "x-signature": "0xabcdef1234",
        });
        expect(result.success).toBe(false);
    });
});
