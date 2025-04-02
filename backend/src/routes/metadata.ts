/**
 * Metadata API routes — encryption, upload to IPFS, and GDPR deletion.
 *
 * POST /api/v1/metadata/encrypt — Encrypt sensitive data with wallet-derived key
 * POST /api/v1/metadata/upload  — Upload encrypted metadata + NFT JSON to IPFS
 * DELETE /api/v1/metadata/:cid  — Unpin from IPFS (GDPR right to erasure)
 */
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { EncryptMetadataSchema, UploadMetadataSchema, DeleteMetadataParamsSchema } from "../validators/schemas";
import { encryptWithSignature } from "../services/encryption";
import { uploadMetadata, uploadEncryptedData, unpinData } from "../services/ipfs";
import { authMiddleware } from "../middleware/auth";
import { rateLimitMiddleware } from "../middleware/rate-limit";
import { env } from "../config/env";
import type { NFTMetadata } from "../types";

const metadataRoutes = new Hono();

/**
 * POST /encrypt — Encrypt sensitive PII with the user's wallet-derived AES-256 key.
 * The server never stores the key — only the user can decrypt via their signature.
 */
metadataRoutes.post(
    "/encrypt",
    rateLimitMiddleware("sensitive"),
    authMiddleware(),
    zValidator("json", EncryptMetadataSchema),
    async (c) => {
        const { data, signature } = c.req.valid("json");

        // Encrypt data using the wallet signature as key material
        const { ciphertext, iv } = await encryptWithSignature(data, signature);

        return c.json({
            success: true,
            data: {
                encryptedData: ciphertext,
                iv,
                algorithm: "AES-256-GCM",
                keyDerivation: "SHA-256(signature)",
            },
            timestamp: Date.now(),
        });
    },
);

/**
 * POST /upload — Upload encrypted data + public NFT metadata to IPFS via Pinata.
 * Returns both CIDs for on-chain storage reference.
 */
metadataRoutes.post(
    "/upload",
    rateLimitMiddleware("sensitive"),
    authMiddleware(),
    zValidator("json", UploadMetadataSchema),
    async (c) => {
        const { encryptedData, iv, metadata } = c.req.valid("json");

        // 1. Upload encrypted data blob to IPFS
        const encryptedResult = await uploadEncryptedData(encryptedData, iv);

        // 2. Build OpenSea-compatible NFT metadata JSON
        const nftMetadata: NFTMetadata = {
            name: metadata.name,
            description: metadata.description,
            image: `${env.API_BASE_URL}/api/v1/badge/PENDING?format=png&size=512`,
            external_url: `${env.API_BASE_URL}/token/PENDING`,
            attributes: [
                { trait_type: "Vaccine Type", value: metadata.vaccineType },
                { trait_type: "Vaccine Full Name", value: metadata.vaccineFullName },
                { trait_type: "Dose", value: metadata.dose },
                { trait_type: "Max Doses", value: metadata.maxDoses },
                { trait_type: "Vaccination Date", display_type: "date", value: metadata.vaccinationDate },
                { trait_type: "Requires Booster", value: metadata.requiresBooster ? "Yes" : "No" },
                { trait_type: "Soulbound", value: "Yes" },
                { trait_type: "Record Status", value: "Active" },
                { trait_type: "Encrypted Data CID", value: encryptedResult.cid },
            ],
        };

        // Add expiration attribute if applicable
        if (metadata.expirationDate > 0) {
            nftMetadata.attributes.push({
                trait_type: "Expiration Date",
                display_type: "date",
                value: metadata.expirationDate,
            });
        }

        // 3. Upload NFT metadata to IPFS
        const metadataResult = await uploadMetadata(nftMetadata);

        return c.json({
            success: true,
            data: {
                metadataCid: metadataResult.cid,
                metadataUri: metadataResult.uri,
                encryptedDataCid: encryptedResult.cid,
                encryptedDataUri: encryptedResult.uri,
            },
            timestamp: Date.now(),
        });
    },
);

/**
 * DELETE /:cid — Unpin data from IPFS (GDPR right to erasure).
 * Combined with key destruction (user stops signing), data becomes inaccessible.
 */
metadataRoutes.delete(
    "/:cid",
    rateLimitMiddleware("sensitive"),
    authMiddleware(),
    zValidator("param", DeleteMetadataParamsSchema),
    async (c) => {
        const { cid } = c.req.valid("param");

        const result = await unpinData(cid);

        return c.json({
            success: true,
            data: {
                cid,
                unpinned: result.success,
                unpinnedAt: result.unpinnedAt,
                note: "Data may remain cached on other IPFS nodes. Without the encryption key, it is unreadable.",
            },
            timestamp: Date.now(),
        });
    },
);

export default metadataRoutes;
