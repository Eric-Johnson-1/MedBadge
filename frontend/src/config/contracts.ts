/**
 * Contract ABI exports for frontend use with Wagmi hooks.
 * These are the read/write function ABIs needed by the UI.
 */

export const MedBadgeSBTABI = [
    // Read functions
    {
        type: "function",
        name: "getRecord",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [
            { name: "vaccineTypeId", type: "uint16" },
            { name: "dose", type: "uint8" },
            { name: "timestamp", type: "uint48" },
            { name: "expirationTimestamp", type: "uint48" },
            { name: "registrar", type: "address" },
            { name: "status", type: "uint8" },
        ],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "isRecordValid",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [{ name: "", type: "bool" }],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "totalSupply",
        inputs: [],
        outputs: [{ name: "", type: "uint256" }],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "tokenURI",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [{ name: "", type: "string" }],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "locked",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [{ name: "", type: "bool" }],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "ownerOf",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [{ name: "", type: "address" }],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "revocationReason",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [{ name: "", type: "string" }],
        stateMutability: "view",
    },
    // Write functions
    {
        type: "function",
        name: "mintVaccination",
        inputs: [
            { name: "vaccinee", type: "address" },
            { name: "vaccineTypeId", type: "uint16" },
            { name: "dose", type: "uint8" },
            { name: "expirationTimestamp", type: "uint48" },
            { name: "metadataURI", type: "string" },
        ],
        outputs: [{ name: "", type: "uint256" }],
        stateMutability: "nonpayable",
    },
    {
        type: "function",
        name: "revokeRecord",
        inputs: [
            { name: "tokenId", type: "uint256" },
            { name: "reason", type: "string" },
        ],
        outputs: [],
        stateMutability: "nonpayable",
    },
] as const;

export const VaccineRegistryABI = [
    {
        type: "function",
        name: "getVaccineType",
        inputs: [{ name: "id", type: "uint16" }],
        outputs: [
            { name: "name", type: "string" },
            { name: "fullName", type: "string" },
            { name: "maxDoses", type: "uint8" },
            { name: "requiresBooster", type: "bool" },
            { name: "active", type: "bool" },
        ],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "nextVaccineId",
        inputs: [],
        outputs: [{ name: "", type: "uint16" }],
        stateMutability: "view",
    },
] as const;

export const RegistrarManagerABI = [
    {
        type: "function",
        name: "isRegistrar",
        inputs: [{ name: "addr", type: "address" }],
        outputs: [{ name: "", type: "bool" }],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "getInstitution",
        inputs: [{ name: "id", type: "uint16" }],
        outputs: [
            { name: "name", type: "string" },
            { name: "admin", type: "address" },
            { name: "active", type: "bool" },
            { name: "registrarCount", type: "uint32" },
        ],
        stateMutability: "view",
    },
] as const;
