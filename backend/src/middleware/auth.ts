/**
 * Wallet signature verification middleware.
 * Supports both EOA (ecrecover) and ERC-1271 smart contract wallet signatures.
 * Verifies that:
 *   1. Request timestamp is within the allowed window (5 min)
 *   2. The recovered signer matches the claimed address
 */
import type { Context, Next } from "hono";
import { verifyMessage, type Address, type Hex, hashMessage, getContract } from "viem";
import { publicClient } from "../config/chain";
import { ERC1271ABI, ERC1271_MAGIC_VALUE } from "../config/contracts";
import { SIGNATURE_MESSAGES, QR_CODE_VALIDITY_SECONDS } from "../config/constants";

/**
 * Verify that a signature was produced by the claimed address.
 * Tries EOA ecrecover first, then falls back to ERC-1271 for smart contract wallets.
 */
export async function verifyWalletSignature(
    message: string,
    signature: Hex,
    claimedAddress: Address,
): Promise<boolean> {
    // Attempt 1: EOA signature verification via ecrecover
    try {
        const isValid = await verifyMessage({
            address: claimedAddress,
            message,
            signature,
        });
        if (isValid) return true;
    } catch {
        // Not a valid EOA signature — try ERC-1271
    }

    // Attempt 2: ERC-1271 smart contract wallet verification
    try {
        const messageHash = hashMessage(message);
        const contract = getContract({
            address: claimedAddress,
            abi: ERC1271ABI,
            client: publicClient,
        });

        const magicValue = await contract.read.isValidSignature([messageHash, signature]);
        return magicValue === ERC1271_MAGIC_VALUE;
    } catch {
        // Contract doesn't implement ERC-1271 or call failed
        return false;
    }
}

/**
 * Hono middleware: verifies wallet signature from request headers.
 * Required headers: x-address, x-timestamp, x-signature
 */
export function authMiddleware() {
    return async (c: Context, next: Next) => {
        const address = c.req.header("x-address") as Address | undefined;
        const timestampStr = c.req.header("x-timestamp");
        const signature = c.req.header("x-signature") as Hex | undefined;

        if (!address || !timestampStr || !signature) {
            return c.json({ success: false, error: "Missing authentication headers" }, 401);
        }

        const timestamp = parseInt(timestampStr, 10);
        if (isNaN(timestamp)) {
            return c.json({ success: false, error: "Invalid timestamp" }, 401);
        }

        // Check timestamp freshness (within 5 minutes)
        const now = Math.floor(Date.now() / 1000);
        if (Math.abs(now - timestamp) > QR_CODE_VALIDITY_SECONDS) {
            return c.json({ success: false, error: "Request expired" }, 401);
        }

        // Construct the signed message
        const message = `${SIGNATURE_MESSAGES.API_REQUEST}\nAddress: ${address}\nTimestamp: ${timestamp}`;

        // Verify signature against claimed address
        const isValid = await verifyWalletSignature(message, signature, address);
        if (!isValid) {
            return c.json({ success: false, error: "Invalid signature" }, 401);
        }

        // Store verified address in context for downstream handlers
        c.set("verifiedAddress", address.toLowerCase());
        await next();
    };
}
