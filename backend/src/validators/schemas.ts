/**
 * Zod schemas for API request validation.
 * Provides strict input validation for all endpoints with clear error messages.
 */
import { z } from "zod";

/** Ethereum address validation (checksummed or lowercase) */
const ethereumAddress = z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address");

/** Hex-encoded signature */
const hexSignature = z.string().regex(/^0x[a-fA-F0-9]+$/, "Invalid hex signature");

// ═══════════════════════════════════════════════════════════════════════
//                    Metadata Service Schemas
// ═══════════════════════════════════════════════════════════════════════

/** Request body for POST /api/v1/metadata/encrypt */
export const EncryptMetadataSchema = z.object({
    /** Data to encrypt (stringified JSON of sensitive information) */
    data: z.string().min(1, "Data is required").max(10_000, "Data too large"),
    /** Wallet signature for authentication */
    signature: hexSignature,
    /** Signer's address */
    address: ethereumAddress,
    /** Request timestamp */
    timestamp: z.coerce.number().int().positive(),
});

/** Request body for POST /api/v1/metadata/upload */
export const UploadMetadataSchema = z.object({
    /** Encrypted data (base64) */
    encryptedData: z.string().min(1),
    /** Initialization vector (base64) */
    iv: z.string().min(1),
    /** NFT metadata attributes */
    metadata: z.object({
        name: z.string().min(1).max(200),
        description: z.string().min(1).max(1000),
        vaccineType: z.string().min(1),
        vaccineFullName: z.string().min(1),
        dose: z.coerce.number().int().min(1).max(255),
        maxDoses: z.coerce.number().int().min(1).max(255),
        vaccinationDate: z.coerce.number().int(),
        expirationDate: z.coerce.number().int().min(0),
        requiresBooster: z.boolean(),
        registrar: ethereumAddress,
        institutionId: z.coerce.number().int().min(0),
    }),
    /** Wallet signature */
    signature: hexSignature,
    /** Signer's address */
    address: ethereumAddress,
    /** Request timestamp */
    timestamp: z.coerce.number().int().positive(),
});

/** Path params for DELETE /api/v1/metadata/:cid */
export const DeleteMetadataParamsSchema = z.object({
    cid: z.string().min(1, "CID is required"),
});

// ═══════════════════════════════════════════════════════════════════════
//                    Badge Service Schemas
// ═══════════════════════════════════════════════════════════════════════

/** Path params for GET /api/v1/badge/:tokenId */
export const BadgeParamsSchema = z.object({
    tokenId: z.coerce.number().int().min(0, "Invalid token ID"),
});

/** Query params for GET /api/v1/badge/:tokenId */
export const BadgeQuerySchema = z.object({
    lang: z.string().default("en"),
    format: z.enum(["svg", "png", "webp"]).default("svg"),
    size: z.coerce.number().pipe(z.union([z.literal(256), z.literal(512), z.literal(1024)])).default(512),
});

// ═══════════════════════════════════════════════════════════════════════
//                    Query Service Schemas
// ═══════════════════════════════════════════════════════════════════════

/** Path params for user endpoints */
export const UserAddressParamsSchema = z.object({
    address: ethereumAddress,
});

/** Query params for GET /api/v1/user/:address/records */
export const UserRecordsQuerySchema = z.object({
    status: z.enum(["active", "revoked", "all"]).default("all"),
    vaccine: z.string().optional(), // Comma-separated vaccine names
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
});

/** Path params for GET /api/v1/institutions/:id */
export const InstitutionParamsSchema = z.object({
    id: z.coerce.number().int().min(1),
});

// ═══════════════════════════════════════════════════════════════════════
//                    Auth Header Schemas
// ═══════════════════════════════════════════════════════════════════════

/** Authentication headers for signed requests */
export const AuthHeadersSchema = z.object({
    "x-address": ethereumAddress,
    "x-timestamp": z.coerce.number().int().positive(),
    "x-signature": hexSignature,
});

export type EncryptMetadataInput = z.infer<typeof EncryptMetadataSchema>;
export type UploadMetadataInput = z.infer<typeof UploadMetadataSchema>;
export type BadgeQuery = z.infer<typeof BadgeQuerySchema>;
export type UserRecordsQuery = z.infer<typeof UserRecordsQuerySchema>;
export type AuthHeaders = z.infer<typeof AuthHeadersSchema>;
