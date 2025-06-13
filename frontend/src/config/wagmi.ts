/**
 * Wagmi configuration — defines supported chains, transports, and wallet connectors.
 * Uses ConnectKit for a polished wallet connection UX.
 */
import { getDefaultConfig } from "connectkit";
import { createConfig, http } from "wagmi";
import { baseSepolia, base } from "wagmi/chains";

/** Wagmi config with ConnectKit defaults */
export const wagmiConfig = createConfig(
    getDefaultConfig({
        // Chains supported by MedBadge
        chains: [baseSepolia, base],
        transports: {
            [baseSepolia.id]: http(
                process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org",
            ),
            [base.id]: http(
                process.env.NEXT_PUBLIC_BASE_RPC_URL || "https://mainnet.base.org",
            ),
        },

        // WalletConnect project ID (required for mobile wallet support)
        walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "",

        // App metadata for wallet connection UI
        appName: "MedBadge",
        appDescription: "Blockchain-based Vaccination Record Management with Soulbound Tokens",
        appUrl: "https://medbadge.xyz",
        appIcon: "/medbadge-icon.png",
    }),
);

/** Contract addresses — configured per environment */
export const contractAddresses = {
    medBadgeSBT: (process.env.NEXT_PUBLIC_MEDBADGE_SBT_ADDRESS ||
        "0x0000000000000000000000000000000000000000") as `0x${string}`,
    vaccineRegistry: (process.env.NEXT_PUBLIC_VACCINE_REGISTRY_ADDRESS ||
        "0x0000000000000000000000000000000000000000") as `0x${string}`,
    registrarManager: (process.env.NEXT_PUBLIC_REGISTRAR_MANAGER_ADDRESS ||
        "0x0000000000000000000000000000000000000000") as `0x${string}`,
} as const;

/** Backend API URL */
export const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";
