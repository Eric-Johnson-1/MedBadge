/**
 * Dynamic chain configuration — selects the Viem chain object based on CHAIN_ID env var.
 * Eliminates hardcoded `baseSepolia` imports throughout the codebase.
 */
import { base, baseSepolia, type Chain } from "viem/chains";
import { createPublicClient, http } from "viem";
import { env } from "./env";

/** Supported chain map — extend as needed */
const CHAIN_MAP: Record<number, Chain> = {
    [base.id]: base,               // 8453 — Base Mainnet
    [baseSepolia.id]: baseSepolia,  // 84532 — Base Sepolia
} as const;

/**
 * Get the Viem chain object for the configured CHAIN_ID.
 * Throws at startup if the chain is not supported.
 */
export function getChain(): Chain {
    const chain = CHAIN_MAP[env.CHAIN_ID];
    if (!chain) {
        throw new Error(
            `Unsupported CHAIN_ID: ${env.CHAIN_ID}. Supported: ${Object.keys(CHAIN_MAP).join(", ")}`,
        );
    }
    return chain;
}

/** Resolved chain — validated at module load time (fail-fast) */
export const chain = getChain();

/** Shared public client — uses the dynamically resolved chain */
export const publicClient = createPublicClient({
    chain,
    transport: http(env.BASE_RPC_URL),
});
