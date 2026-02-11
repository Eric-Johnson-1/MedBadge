import { z } from "zod";

/**
 * Environment variable schema — validates all required config at startup.
 * In production mode, critical variables (contract addresses, API keys) MUST be explicitly set.
 * In development mode, sensible defaults are applied for local testing.
 */
const isProduction = process.env.NODE_ENV === "production";

/**
 * Helper: require a value in production, allow default in development.
 * In dev mode, wraps the schema with .or(z.literal("")) to accept empty strings,
 * then applies the default value. This prevents .min(1) failures on dev defaults.
 */
function requiredInProduction<T extends z.ZodTypeAny>(schema: T, devDefault: z.input<T>) {
    if (isProduction) return schema;
    // In development, allow empty strings to pass validation before applying default
    return schema.or(z.literal("")).default(devDefault) as unknown as T;
}

const envSchema = z.object({
    // Server
    PORT: z.coerce.number().default(3001),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

    // Blockchain
    BASE_RPC_URL: z.string().url().default("https://sepolia.base.org"),
    CHAIN_ID: z.coerce.number().default(84532), // Base Sepolia

    // Contract addresses — REQUIRED in production
    MEDBADGE_SBT_ADDRESS: requiredInProduction(
        z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid contract address"),
        "0x0000000000000000000000000000000000000000",
    ),
    VACCINE_REGISTRY_ADDRESS: requiredInProduction(
        z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid contract address"),
        "0x0000000000000000000000000000000000000000",
    ),
    REGISTRAR_MANAGER_ADDRESS: requiredInProduction(
        z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid contract address"),
        "0x0000000000000000000000000000000000000000",
    ),

    // IPFS / Pinata — REQUIRED in production
    PINATA_JWT: requiredInProduction(z.string().min(1, "PINATA_JWT is required"), ""),
    PINATA_GATEWAY_URL: z.string().url().default("https://gateway.pinata.cloud"),

    // Upstash Redis — REQUIRED in production (rate limiting)
    UPSTASH_REDIS_REST_URL: requiredInProduction(
        z.string().url(),
        "http://localhost:6379",
    ),
    UPSTASH_REDIS_REST_TOKEN: requiredInProduction(
        z.string().min(1, "UPSTASH_REDIS_REST_TOKEN is required for rate limiting"),
        "",
    ),

    // The Graph
    THE_GRAPH_URL: requiredInProduction(
        z.string().url(),
        "https://api.thegraph.com/subgraphs/name/medbadge/core",
    ),

    // CORS
    CORS_ORIGINS: z.string().default("http://localhost:3000,http://localhost:5173"),

    // API base URL (for badge image URLs in metadata)
    API_BASE_URL: z.string().url().default("http://localhost:3001"),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parse and validate environment variables.
 * Call once at startup — will throw if any required var is missing.
 * In production, critical variables (contract addresses, API keys) are mandatory.
 */
export function loadEnv(): Env {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
        console.error("❌ Environment validation failed:");
        for (const issue of result.error.issues) {
            console.error(`   ${issue.path.join(".")}: ${issue.message}`);
        }
        throw new Error("Missing or invalid environment variables. See errors above.");
    }
    return result.data;
}

/** Singleton env instance */
export const env = loadEnv();

