/**
 * Pinata IPFS service — upload encrypted metadata and manage pins.
 * Supports GDPR "right to erasure" via unpin + key destruction.
 *
 * Uses Pinata SDK v1 API — cid-based responses, `files.delete()` for unpin.
 */
import { PinataSDK } from "pinata";
import { env } from "../config/env";
import type { NFTMetadata } from "../types";

/** Lazy-initialized Pinata client */
let pinataClient: PinataSDK | null = null;

function getPinata(): PinataSDK {
    if (!pinataClient) {
        if (!env.PINATA_JWT) {
            throw new Error("PINATA_JWT not configured");
        }
        pinataClient = new PinataSDK({ pinataJwt: env.PINATA_JWT });
    }
    return pinataClient;
}

/**
 * Upload NFT metadata JSON to IPFS via Pinata.
 * Returns the IPFS CID and gateway URL.
 */
export async function uploadMetadata(
    metadata: NFTMetadata,
    tokenId?: number,
): Promise<{ cid: string; uri: string }> {
    const pinata = getPinata();

    const result = await pinata.upload.json(metadata).addMetadata({
        name: `medbadge-${tokenId ?? "metadata"}`,
        keyvalues: {
            project: "medbadge",
            type: "nft-metadata",
        },
    });

    return {
        cid: result.cid,
        uri: `ipfs://${result.cid}`,
    };
}

/**
 * Upload encrypted data blob to IPFS.
 * Used for sensitive information (encrypted with user's key).
 */
export async function uploadEncryptedData(
    encryptedData: string,
    iv: string,
    associatedTokenId?: number,
): Promise<{ cid: string; uri: string }> {
    const pinata = getPinata();

    const blob = new Blob(
        [JSON.stringify({ encryptedData, iv, version: 1 })],
        { type: "application/json" },
    );

    const file = new File([blob], `medbadge-encrypted-${associatedTokenId ?? Date.now()}.json`, {
        type: "application/json",
    });

    const result = await pinata.upload.file(file).addMetadata({
        name: `medbadge-encrypted-${associatedTokenId ?? "data"}`,
        keyvalues: {
            project: "medbadge",
            type: "encrypted-data",
        },
    });

    return {
        cid: result.cid,
        uri: `ipfs://${result.cid}`,
    };
}

/**
 * Unpin data from IPFS (GDPR right to erasure).
 * Uses `files.delete()` in Pinata SDK v1.
 * Combined with key destruction, this makes data unreachable.
 */
export async function unpinData(cid: string): Promise<{ success: boolean; unpinnedAt: number }> {
    const pinata = getPinata();

    // Find the file ID by CID first, then delete
    const fileList = await pinata.files.list().cid(cid);
    if (fileList.files.length === 0) {
        return { success: false, unpinnedAt: 0 };
    }

    const fileId = fileList.files[0]!.id;
    await pinata.files.delete([fileId]);

    return {
        success: true,
        unpinnedAt: Date.now(),
    };
}

/**
 * Check if a CID is currently pinned on Pinata.
 */
export async function isPinned(cid: string): Promise<boolean> {
    try {
        const pinata = getPinata();
        const result = await pinata.files.list().cid(cid);
        return result.files.length > 0;
    } catch {
        return false;
    }
}
