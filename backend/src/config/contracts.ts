/**
 * Contract ABIs for on-chain interactions via Viem.
 * These are the minimal ABI definitions needed for read-only operations.
 */

export const MedBadgeSBTABI = [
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
        name: "ownerOf",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [{ name: "", type: "address" }],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "recordStatus",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [{ name: "", type: "uint8" }],
        stateMutability: "view",
    },
    {
        type: "function",
        name: "revocationReason",
        inputs: [{ name: "tokenId", type: "uint256" }],
        outputs: [{ name: "", type: "string" }],
        stateMutability: "view",
    },
    // Events for indexing
    {
        type: "event",
        name: "VaccinationMinted",
        inputs: [
            { name: "tokenId", type: "uint256", indexed: true },
            { name: "vaccinee", type: "address", indexed: true },
            { name: "vaccineTypeId", type: "uint16", indexed: false },
            { name: "dose", type: "uint8", indexed: false },
            { name: "timestamp", type: "uint48", indexed: false },
            { name: "registrar", type: "address", indexed: true },
        ],
    },
    {
        type: "event",
        name: "RecordRevoked",
        inputs: [
            { name: "tokenId", type: "uint256", indexed: true },
            { name: "revokedBy", type: "address", indexed: true },
            { name: "reason", type: "string", indexed: false },
        ],
    },
    {
        type: "event",
        name: "RecordReinstated",
        inputs: [
            { name: "tokenId", type: "uint256", indexed: true },
            { name: "reinstatedBy", type: "address", indexed: true },
        ],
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
    {
        type: "function",
        name: "isValidVaccination",
        inputs: [
            { name: "vaccineTypeId", type: "uint16" },
            { name: "dose", type: "uint8" },
        ],
        outputs: [{ name: "valid", type: "bool" }],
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
        name: "getRegistrarInstitution",
        inputs: [{ name: "registrar", type: "address" }],
        outputs: [{ name: "", type: "uint16" }],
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
    {
        type: "function",
        name: "nextInstitutionId",
        inputs: [],
        outputs: [{ name: "", type: "uint16" }],
        stateMutability: "view",
    },
] as const;

/** ERC-1271 interface for smart contract wallet signature validation */
export const ERC1271ABI = [
    {
        type: "function",
        name: "isValidSignature",
        inputs: [
            { name: "hash", type: "bytes32" },
            { name: "signature", type: "bytes" },
        ],
        outputs: [{ name: "magicValue", type: "bytes4" }],
        stateMutability: "view",
    },
] as const;

/** ERC-1271 magic value indicating a valid signature */
export const ERC1271_MAGIC_VALUE = "0x1626ba7e";
