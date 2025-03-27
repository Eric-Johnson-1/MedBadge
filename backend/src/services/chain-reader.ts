/**
 * Chain reader service — Viem-based on-chain data access.
 * Provides type-safe read-only access to MedBadge contracts.
 * All calls are `view` functions (zero Gas cost).
 */
import { type Address, getContract } from "viem";
import { publicClient } from "../config/chain";
import { env } from "../config/env";
import { MedBadgeSBTABI, VaccineRegistryABI, RegistrarManagerABI } from "../config/contracts";
import type { VaccinationRecord, VaccineType, Institution, RecordStatus } from "../types";

/** Contract instances */
const sbtContract = getContract({
    address: env.MEDBADGE_SBT_ADDRESS as Address,
    abi: MedBadgeSBTABI,
    client: publicClient,
});

const vaccineRegistryContract = getContract({
    address: env.VACCINE_REGISTRY_ADDRESS as Address,
    abi: VaccineRegistryABI,
    client: publicClient,
});

const registrarManagerContract = getContract({
    address: env.REGISTRAR_MANAGER_ADDRESS as Address,
    abi: RegistrarManagerABI,
    client: publicClient,
});

// ═══════════════════════════════════════════════════════════════════════
//                      SBT Contract Reads
// ═══════════════════════════════════════════════════════════════════════

/** Get a vaccination record by token ID */
export async function getRecord(tokenId: bigint): Promise<VaccinationRecord | null> {
    try {
        const [vaccineTypeId, dose, timestamp, expirationTimestamp, registrar, status] =
            await sbtContract.read.getRecord([tokenId]);

        const owner = await sbtContract.read.ownerOf([tokenId]);
        const metadataURI = await sbtContract.read.tokenURI([tokenId]);

        let revocationReason: string | undefined;
        if (Number(status) === 1) {
            revocationReason = await sbtContract.read.revocationReason([tokenId]);
        }

        return {
            tokenId,
            vaccineTypeId: Number(vaccineTypeId),
            dose: Number(dose),
            timestamp: Number(timestamp),
            expirationTimestamp: Number(expirationTimestamp),
            registrar: registrar as Address,
            owner: owner as Address,
            status: Number(status) as RecordStatus,
            revocationReason,
            metadataURI: metadataURI as string,
        };
    } catch {
        return null;
    }
}

/** Check if a record is valid (active and not expired) */
export async function isRecordValid(tokenId: bigint): Promise<boolean> {
    try {
        return await sbtContract.read.isRecordValid([tokenId]) as boolean;
    } catch {
        return false;
    }
}

/** Get total supply of minted tokens */
export async function getTotalSupply(): Promise<bigint> {
    return await sbtContract.read.totalSupply() as bigint;
}

// ═══════════════════════════════════════════════════════════════════════
//                    VaccineRegistry Reads
// ═══════════════════════════════════════════════════════════════════════

/** Get a single vaccine type by ID */
export async function getVaccineType(id: number): Promise<VaccineType | null> {
    try {
        const [name, fullName, maxDoses, requiresBooster, active] =
            await vaccineRegistryContract.read.getVaccineType([id]);

        return {
            id,
            name: name as string,
            fullName: fullName as string,
            maxDoses: Number(maxDoses),
            requiresBooster: requiresBooster as boolean,
            active: active as boolean,
        };
    } catch {
        return null;
    }
}

/** Get all registered vaccine types (parallel fetch for performance) */
export async function getAllVaccineTypes(): Promise<VaccineType[]> {
    const nextId = await vaccineRegistryContract.read.nextVaccineId();
    const count = Number(nextId);

    // Fetch all vaccine types in parallel instead of sequential loop
    const results = await Promise.all(
        Array.from({ length: count }, (_, i) => getVaccineType(i)),
    );

    return results.filter((v): v is VaccineType => v !== null);
}

// ═══════════════════════════════════════════════════════════════════════
//                   RegistrarManager Reads
// ═══════════════════════════════════════════════════════════════════════

/** Check if an address is an active registrar */
export async function isRegistrar(address: Address): Promise<boolean> {
    try {
        return await registrarManagerContract.read.isRegistrar([address]) as boolean;
    } catch {
        return false;
    }
}

/** Get institution details by ID */
export async function getInstitution(id: number): Promise<Institution | null> {
    try {
        const [name, admin, active, registrarCount] =
            await registrarManagerContract.read.getInstitution([id]);

        return {
            id,
            name: name as string,
            admin: admin as Address,
            active: active as boolean,
            registrarCount: Number(registrarCount),
        };
    } catch {
        return null;
    }
}

/** Get the total number of registered institutions */
export async function getInstitutionCount(): Promise<number> {
    const nextId = await registrarManagerContract.read.nextInstitutionId();
    return Number(nextId) - 1; // IDs start at 1
}

/** Export the public client for direct use in other services */
export { publicClient } from "../config/chain";
